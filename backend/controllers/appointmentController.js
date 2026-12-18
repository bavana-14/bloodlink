const Appointment = require("../models/Appointment");
const BloodRequest = require("../models/BloodRequest");
const Donor = require("../models/Donor");
const DonorResponse = require("../models/DonorResponse");
const Notification = require("../models/Notification");
const logActivity = require("../utils/auditLog");
const { hasRole } = require("../middleware/auth");

const activeStatuses = ["Proposed", "Awaiting Confirmation", "Confirmed", "Reschedule Requested", "Rescheduled"];

function isPast(date) {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return true;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return parsed < today;
}

async function participant(appointment, user) {
  if (user.role === "admin" || String(appointment.userId) === String(user._id)) return "user";
  const donor = await Donor.findOne({ _id: appointment.donorId, user: user._id }).select("_id");
  return donor ? "donor" : null;
}

async function notify(req, appointment, title, message, dedupeKey) {
  const target = String(appointment.proposedBy) === String(appointment.userId) ? appointment.donorId : appointment.userId;
  const donor = await Donor.findById(appointment.donorId).select("user");
  const recipient = target.equals?.(appointment.donorId) ? donor?.user : target;
  if (!recipient) return;
  const notification = await Notification.findOneAndUpdate(
    { dedupeKey },
    { $setOnInsert: { recipient, userId: recipient, title, message, type: "response", notificationType: "response", bloodRequest: appointment.requestId, dedupeKey } },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
  );
  req.app.get("io")?.to(String(recipient)).emit("notification", notification);
}

exports.create = async (req, res) => {
  const { requestId, donorId, proposedDate } = req.body;
  if (!requestId || !donorId || !proposedDate || isPast(proposedDate)) return res.status(400).json({ message: "Provide a request, donor, and future proposed date" });
  const [request, donor] = await Promise.all([BloodRequest.findById(requestId), Donor.findById(donorId)]);
  if (!request || !donor) return res.status(404).json({ message: "Request or donor not found" });
  const donorResponse = await DonorResponse.findOne({ requestId: request._id, donorId: donor._id, responseStatus: "accepted" });
  if (!donorResponse || !(request.selectedDonors || []).some(id => id.equals(donor._id))) return res.status(409).json({ message: "The requester must select an accepted donor before scheduling" });
  const isRequester = String(request.requester) === String(req.user._id);
  const isDonor = String(donor.user) === String(req.user._id);
  if (!isRequester && !isDonor && req.user.role !== "admin") return res.status(403).json({ message: "Only the requester or selected donor can schedule this appointment" });
  const date = new Date(proposedDate);
  const existing = await Appointment.findOne({ requestId: request._id, donorId: donor._id });
  const conflictFilter = { donorId: donor._id, proposedDate: date, status: { $in: activeStatuses } };
  if (existing) conflictFilter._id = { $ne: existing._id };
  if (await Appointment.exists(conflictFilter)) return res.status(409).json({ message: "This donor already has an appointment at that date and time" });

  let appointment = existing;
  const now = new Date();
  if (appointment) {
    appointment.rescheduleHistory.push({ date: appointment.proposedDate, time: appointment.proposedTime, notes: appointment.notes, proposedBy: appointment.proposedBy, proposedAt: now, status: "proposed" });
    appointment.proposedDate = date;
    appointment.proposedTime = String(req.body.proposedTime || "");
    appointment.notes = String(req.body.notes || "");
    appointment.proposedBy = req.user._id;
    appointment.status = "Awaiting Confirmation";
    appointment.confirmedDate = undefined;
  } else {
    appointment = new Appointment({
      requestId: request._id,
      donorId: donor._id,
      userId: request.requester,
      hospitalName: request.hospitalName,
      proposedDate: date,
      proposedTime: String(req.body.proposedTime || ""),
      notes: String(req.body.notes || ""),
      status: "Awaiting Confirmation",
      proposedBy: req.user._id,
      rescheduleHistory: [{ date, time: String(req.body.proposedTime || ""), notes: String(req.body.notes || ""), proposedBy: req.user._id, status: "proposed" }]
    });
  }
  await appointment.save();
  await logActivity(req.user._id, existing ? "appointment.date_proposed" : "appointment.created", "Appointment", appointment._id, { requestId: request._id });
  await notify(req, appointment, "Donation date proposed", `A donation date was proposed for request ${request.requestId}.`, `appointment:${appointment._id}:proposed:${appointment.updatedAt.getTime()}`);
  return res.status(existing ? 200 : 201).json({ appointment });
};

exports.list = async (req, res) => {
  const filter = {};
  if (req.user.role !== "admin") {
    const donor = hasRole(req.user, "donor") ? await Donor.findOne({ user: req.user._id }).select("_id") : null;
    filter.$or = [{ userId: req.user._id }, ...(donor ? [{ donorId: donor._id }] : [])];
  }
  if (req.query.status && req.query.status !== "All") filter.status = req.query.status;
  if (req.query.requestId) filter.requestId = req.query.requestId;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  const [appointments, total] = await Promise.all([
    Appointment.find(filter).populate("requestId", "requestId bloodGroup requestType city status").populate("donorId", "fullName donorId bloodGroup city profileImage").populate("userId", "fullName name city").sort({ proposedDate: 1 }).skip((page - 1) * limit).limit(limit),
    Appointment.countDocuments(filter)
  ]);
  return res.json({ appointments, pagination: { page, pages: Math.ceil(total / limit), total } });
};

exports.getOne = async (req, res) => {
  const appointment = await Appointment.findById(req.params.id)
    .populate("requestId", "requestId bloodGroup requestType patientName city hospitalName hospitalAddress contactNumber consentToShareContact requiredDate")
    .populate("donorId", "fullName donorId bloodGroup city profileImage phone consentToContact")
    .populate("userId", "fullName name city");
  if (!appointment) return res.status(404).json({ message: "Appointment not found" });
  const currentRole = await participant(appointment, req.user);
  if (!currentRole) return res.status(403).json({ message: "Access denied" });
  const safeAppointment = appointment.toObject();
  if (currentRole === "donor" && req.user.role !== "admin") {
    if (!safeAppointment.requestId?.consentToShareContact) {
      delete safeAppointment.requestId?.patientName;
      delete safeAppointment.requestId?.hospitalAddress;
      delete safeAppointment.requestId?.contactNumber;
    }
    if (safeAppointment.requestId) delete safeAppointment.requestId.consentToShareContact;
  } else if (currentRole === "user" && req.user.role !== "admin") {
    if (!safeAppointment.donorId?.consentToContact) delete safeAppointment.donorId?.phone;
    if (safeAppointment.donorId) delete safeAppointment.donorId.consentToContact;
  }
  return res.json({ appointment: safeAppointment });
};

exports.proposeDate = async (req, res) => {
  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) return res.status(404).json({ message: "Appointment not found" });
  const role = await participant(appointment, req.user);
  if (!role) return res.status(403).json({ message: "Access denied" });
  if (!activeStatuses.includes(appointment.status)) return res.status(409).json({ message: "This appointment can no longer be rescheduled" });
  if (!req.body.proposedDate || isPast(req.body.proposedDate)) return res.status(400).json({ message: "Proposed date must be today or later" });
  const date = new Date(req.body.proposedDate);
  const conflictFilter = { donorId: appointment.donorId, proposedDate: date, status: { $in: activeStatuses }, _id: { $ne: appointment._id } };
  if (await Appointment.exists(conflictFilter)) return res.status(409).json({ message: "This donor already has an appointment at that date and time" });
  appointment.rescheduleHistory.push({ date: appointment.proposedDate, time: appointment.proposedTime, notes: appointment.notes, proposedBy: appointment.proposedBy, proposedAt: new Date(), status: "proposed" });
  appointment.proposedDate = date;
  appointment.proposedTime = String(req.body.proposedTime || appointment.proposedTime);
  appointment.notes = String(req.body.notes || appointment.notes);
  appointment.proposedBy = req.user._id;
  appointment.confirmedDate = undefined;
  appointment.status = role === "donor" ? "Reschedule Requested" : "Awaiting Confirmation";
  await appointment.save();
  await logActivity(req.user._id, "appointment.date_rescheduled", "Appointment", appointment._id, { requestId: appointment.requestId });
  const request = await BloodRequest.findById(appointment.requestId).select("requestId");
  await notify(req, appointment, "Donation date updated", `A new donation date was proposed for request ${request?.requestId || ""}.`, `appointment:${appointment._id}:proposed:${appointment.updatedAt.getTime()}`);
  return res.json({ appointment });
};

exports.confirm = async (req, res) => {
  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) return res.status(404).json({ message: "Appointment not found" });
  if (!await participant(appointment, req.user)) return res.status(403).json({ message: "Access denied" });
  if (!["Proposed", "Awaiting Confirmation", "Reschedule Requested", "Rescheduled"].includes(appointment.status)) return res.status(409).json({ message: "This appointment is not awaiting confirmation" });
  if (String(appointment.proposedBy) === String(req.user._id)) return res.status(403).json({ message: "The other participant must confirm this proposed date" });
  appointment.confirmedDate = appointment.proposedDate;
  appointment.status = "Confirmed";
  const latest = appointment.rescheduleHistory[appointment.rescheduleHistory.length - 1];
  if (latest) latest.status = "confirmed";
  await appointment.save();
  await logActivity(req.user._id, "appointment.confirmed", "Appointment", appointment._id, { requestId: appointment.requestId });
  const request = await BloodRequest.findById(appointment.requestId).select("requestId");
  const donor = await Donor.findById(appointment.donorId).select("user");
  const recipients = [...new Set([appointment.userId, donor?.user].filter(Boolean).map(String))];
  for (const recipient of recipients) {
    const notification = await Notification.findOneAndUpdate(
      { dedupeKey: `appointment:${appointment._id}:confirmed:${recipient}` },
      { $setOnInsert: { recipient, userId: recipient, title: "Appointment confirmed", message: `The donation date for request ${request?.requestId || ""} was confirmed.`, type: "response", notificationType: "response", bloodRequest: appointment.requestId, dedupeKey: `appointment:${appointment._id}:confirmed:${recipient}` } },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
    );
    req.app.get("io")?.to(recipient).emit("notification", notification);
  }
  return res.json({ appointment });
};

exports.cancel = async (req, res) => {
  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) return res.status(404).json({ message: "Appointment not found" });
  if (!await participant(appointment, req.user)) return res.status(403).json({ message: "Access denied" });
  if (["Cancelled", "Completed", "Missed"].includes(appointment.status)) return res.status(409).json({ message: "This appointment cannot be cancelled" });
  appointment.rescheduleHistory.push({ date: appointment.proposedDate, time: appointment.proposedTime, notes: appointment.notes, proposedBy: req.user._id, proposedAt: new Date(), status: "cancelled" });
  appointment.status = "Cancelled";
  appointment.confirmedDate = undefined;
  await appointment.save();
  await logActivity(req.user._id, "appointment.cancelled", "Appointment", appointment._id, { requestId: appointment.requestId });
  const request = await BloodRequest.findById(appointment.requestId).select("requestId");
  await notify(req, appointment, "Appointment cancelled", `The appointment for request ${request?.requestId || ""} was cancelled.`, `appointment:${appointment._id}:cancelled`);
  return res.json({ appointment });
};
