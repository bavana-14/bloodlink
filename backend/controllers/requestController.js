const BloodRequest = require("../models/BloodRequest");
const Donor = require("../models/Donor");
const DonorResponse = require("../models/DonorResponse");
const Appointment = require("../models/Appointment");
const Donation = require("../models/Donation");
const Notification = require("../models/Notification");
const { compatibleDonorGroups } = require("../utils/bloodCompatibility");
const logActivity = require("../utils/auditLog");
const { hasRole } = require("../middleware/auth");

const isOwner = (request, user) => user.role === "admin" || request.requester.toString() === user._id.toString();
const activeStatuses = ["Pending", "Donor Contacted", "Accepted", "Matching"];

async function createNotification(req, { recipient, request, title, message, type, dedupeKey }) {
  const notification = await Notification.findOneAndUpdate(
    { dedupeKey },
    { $setOnInsert: { recipient, userId: recipient, title, message, type, notificationType: type, bloodRequest: request._id, dedupeKey } },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
  );
  req.app.get("io")?.to(recipient.toString()).emit("notification", notification);
  return notification;
}

function isPastDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return true;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return date < today;
}

exports.getPublicEmergencyRequests = async (req, res) => {
  const requestedPage = Number(req.query.page || 1);
  const requestedLimit = Number(req.query.limit || 20);
  if (!Number.isInteger(requestedPage) || requestedPage < 1 || !Number.isInteger(requestedLimit) || requestedLimit < 1) {
    return res.status(400).json({ message: "Page and limit must be positive integers" });
  }
  const page = requestedPage;
  const limit = Math.min(50, requestedLimit);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const filter = {
    requestType: "EMERGENCY",
    status: { $in: activeStatuses },
    requiredDate: { $gte: today }
  };
  const [requests, total] = await Promise.all([
    BloodRequest.find(filter)
      .select("requestId bloodGroup units hospitalName city district state requiredDate priority status createdAt")
      .sort({ requiredDate: 1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    BloodRequest.countDocuments(filter)
  ]);
  return res.json({ requests, pagination: { page, pages: Math.ceil(total / limit), total } });
};

exports.createRequest = async (req, res) => {
  const required = ["patientName", "bloodGroup", "units", "hospitalName", "hospitalAddress", "city", "contactNumber", "requiredDate"];
  if (required.some(key => req.body[key] === undefined || req.body[key] === "")) return res.status(400).json({ message: "Complete all required request fields" });
  if (!["GENERAL", "EMERGENCY"].includes(req.body.requestType)) return res.status(400).json({ message: "Request type must be GENERAL or EMERGENCY" });
  if (isPastDate(req.body.requiredDate)) return res.status(400).json({ message: "Required date cannot be in the past" });
  if (!Number.isInteger(Number(req.body.units)) || Number(req.body.units) < 1) return res.status(400).json({ message: "Required units must be a positive whole number" });
  if (!/^[+0-9 ()-]{7,20}$/.test(String(req.body.contactNumber))) return res.status(400).json({ message: "Enter a valid contact number" });
  const priority = req.body.requestType === "GENERAL" ? "Normal" : (req.body.priority || "Urgent");
  if (!["Normal", "Urgent", "Critical"].includes(priority)) return res.status(400).json({ message: "Invalid request priority" });

  const request = await BloodRequest.create({
    patientName: String(req.body.patientName).trim(),
    requester: req.user._id,
    bloodGroup: req.body.bloodGroup,
    units: Number(req.body.units),
    requestType: req.body.requestType,
    hospitalName: String(req.body.hospitalName).trim(),
    hospitalAddress: String(req.body.hospitalAddress).trim(),
    city: String(req.body.city).trim(),
    district: String(req.body.district || "").trim(),
    state: String(req.body.state || "").trim(),
    contactNumber: String(req.body.contactNumber).trim(),
    consentToShareContact: req.body.consentToShareContact === true,
    requiredDate: req.body.requiredDate,
    preferredTime: String(req.body.preferredTime || "").trim(),
    priority,
    additionalInfo: String(req.body.additionalInfo || "").trim()
  });
  const groups = compatibleDonorGroups(request.bloodGroup);
  const locationConditions = [{ city: new RegExp(request.city.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") }];
  if (request.district) locationConditions.push({ district: new RegExp(request.district.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") });
  if (request.state) locationConditions.push({ state: new RegExp(request.state.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") });
  const consentField = request.requestType === "EMERGENCY" ? "consentToReceiveEmergency" : "consentToReceiveRequests";
  const donors = await Donor.find({
    bloodGroup: { $in: groups },
    available: true,
    verificationStatus: "verified",
    [consentField]: true,
    $or: locationConditions
  }).select("_id user");
  request.matchedDonors = donors.map(donor => donor._id);
  request.status = donors.length ? "Donor Contacted" : "Pending";
  await request.save();
  await Promise.all(donors.filter(donor => donor.user).map(donor => createNotification(req, {
    recipient: donor.user,
    request,
    title: request.requestType === "EMERGENCY" ? "Potential emergency request" : "Potential blood request",
    message: `${request.requestType === "EMERGENCY" ? "Emergency" : "General"} request ${request.requestId}: ${request.bloodGroup}, ${request.units} unit(s) near ${request.city}.`,
    type: "request",
    dedupeKey: `request:${request._id}:${donor.user}`
  })));
  await logActivity(req.user._id, "request.created", "BloodRequest", request._id, { requestType: request.requestType, bloodGroup: request.bloodGroup, matchedDonors: donors.length });
  return res.status(201).json({ request, potentialDonorCount: donors.length });
};

exports.getRequests = async (req, res) => {
  const filter = req.user.role === "admin" ? {} : { requester: req.user._id };
  if (req.query.requestType && ["GENERAL", "EMERGENCY"].includes(req.query.requestType)) filter.requestType = req.query.requestType;
  if (req.query.status) filter.status = req.query.status;
  if (req.query.search) {
    const term = String(req.query.search).slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [{ requestId: new RegExp(term, "i") }, { city: new RegExp(term, "i") }, { hospitalName: new RegExp(term, "i") }];
  }
  if (req.query.appointmentStatus) {
    const matchingAppointments = await Appointment.find({ status: req.query.appointmentStatus, userId: req.user._id }).select("requestId").lean();
    filter._id = { $in: matchingAppointments.map(item => item.requestId) };
  }
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  const [requests, total] = await Promise.all([
    BloodRequest.find(filter).sort({ createdAt: req.query.sort === "oldest" ? 1 : -1 }).skip((page - 1) * limit).limit(limit).lean(),
    BloodRequest.countDocuments(filter)
  ]);
  if (!requests.length) return res.json({ requests: [], pagination: { page, pages: Math.ceil(total / limit), total } });
  const responses = await DonorResponse.aggregate([
    { $match: { requestId: { $in: requests.map(request => request._id) } } },
    { $group: { _id: "$requestId", accepted: { $sum: { $cond: [{ $eq: ["$responseStatus", "accepted"] }, 1, 0] } }, declined: { $sum: { $cond: [{ $eq: ["$responseStatus", "declined"] }, 1, 0] } } } }
  ]);
  const responseCounts = new Map(responses.map(item => [String(item._id), item]));
  const appointments = await Appointment.find({ requestId: { $in: requests.map(item => item._id) } }).sort({ proposedDate: -1 }).lean();
  const appointmentByRequest = new Map(appointments.map(item => [String(item.requestId), item]));
  return res.json({ requests: requests.map(request => ({
    ...request,
    matchingDonorCount: request.matchedDonors?.length || 0,
    acceptedDonorCount: responseCounts.get(String(request._id))?.accepted || 0,
    declinedResponseCount: responseCounts.get(String(request._id))?.declined || 0,
    appointmentSummary: appointmentByRequest.get(String(request._id)) || null
  })), pagination: { page, pages: Math.ceil(total / limit), total } });
};

exports.getMatches = async (req, res) => {
  const donor = await Donor.findOne({ user: req.user._id }).select("_id");
  if (!donor) return res.status(404).json({ message: "Donor profile not found" });
  const filter = { matchedDonors: donor._id };
  if (["GENERAL", "EMERGENCY"].includes(req.query.requestType)) filter.requestType = req.query.requestType;
  if (req.query.status && req.query.status !== "All") filter.status = req.query.status;
  if (req.query.search) {
    const term = String(req.query.search).slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [{ requestId: new RegExp(term, "i") }, { city: new RegExp(term, "i") }, { hospitalName: new RegExp(term, "i") }];
  }
  if (req.query.appointmentStatus) {
    const matchingAppointments = await Appointment.find({ donorId: donor._id, status: req.query.appointmentStatus }).select("requestId").lean();
    filter._id = { $in: matchingAppointments.map(item => item.requestId) };
  }
  if (req.query.response && ["accepted", "declined", "pending"].includes(req.query.response)) {
    const responseDocs = await DonorResponse.find({ donorId: donor._id }).select("requestId").lean();
    const responseIds = responseDocs.map(item => item.requestId);
    let responseFilter;
    if (req.query.response === "pending") responseFilter = { $nin: responseIds };
    else {
      const matching = await DonorResponse.find({ donorId: donor._id, responseStatus: req.query.response }).select("requestId").lean();
      responseFilter = { $in: matching.map(item => item.requestId) };
    }
    if (filter._id) { filter.$and = [...(filter.$and || []), { _id: filter._id }, { _id: responseFilter }]; delete filter._id; }
    else filter._id = responseFilter;
  }
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  const [requests, total] = await Promise.all([
    BloodRequest.find(filter).sort({ createdAt: req.query.sort === "oldest" ? 1 : -1 }).skip((page - 1) * limit).limit(limit).lean(),
    BloodRequest.countDocuments(filter)
  ]);
  const responses = await DonorResponse.find({ donorId: donor._id, requestId: { $in: requests.map(item => item._id) } }).lean();
  const byRequest = new Map(responses.map(response => [String(response.requestId), response]));
  const appointments = await Appointment.find({ donorId: donor._id, requestId: { $in: requests.map(item => item._id) } }).sort({ proposedDate: -1 }).lean();
  const appointmentByRequest = new Map(appointments.map(item => [String(item.requestId), item]));
  const safeRequests = requests.map(request => {
    const response = byRequest.get(String(request._id));
    const selectedAndConsented = response?.responseStatus === "accepted"
      && (request.selectedDonors || []).some(id => String(id) === String(donor._id))
      && request.consentToShareContact;
    const safeRequest = { ...request, donorResponse: response?.responseStatus || "pending", appointmentSummary: appointmentByRequest.get(String(request._id)) || null };
    if (!selectedAndConsented) {
      delete safeRequest.contactNumber;
      delete safeRequest.hospitalAddress;
      delete safeRequest.patientName;
    }
    return safeRequest;
  });
  return res.json({ requests: safeRequests, pagination: { page, pages: Math.ceil(total / limit), total } });
};

exports.getRequest = async (req, res) => {
  const request = await BloodRequest.findById(req.params.id).lean();
  if (!request) return res.status(404).json({ message: "Request not found" });
  const requester = isOwner(request, req.user);
  const donor = hasRole(req.user, "donor") ? await Donor.findOne({ user: req.user._id }).select("_id fullName bloodGroup city phone consentToContact profileImage") : null;
  if (!requester && (!donor || !request.matchedDonors.some(id => String(id) === String(donor._id)))) return res.status(403).json({ message: "Access denied" });

  const responses = await DonorResponse.find({ requestId: request._id })
    .populate("donorId", "fullName donorId bloodGroup city profileImage phone consentToContact")
    .lean();
  const acceptedSelected = response => response.responseStatus === "accepted" && (request.selectedDonors || []).some(id => String(id) === String(response.donorId?._id));
  if (requester) {
    request.responses = responses.map(response => {
      const donorInfo = response.donorId ? { ...response.donorId } : null;
      if (donorInfo && (!acceptedSelected(response) || !donorInfo.consentToContact)) delete donorInfo.phone;
      if (donorInfo) delete donorInfo.consentToContact;
      return { donor: donorInfo, status: response.responseStatus, reason: response.reason, respondedAt: response.responseDate, selected: acceptedSelected(response) };
    });
  } else {
    const ownResponse = responses.find(response => String(response.donorId?._id) === String(donor._id));
    const acceptedAndSelected = Boolean(ownResponse && acceptedSelected(ownResponse));
    if (!acceptedAndSelected || !request.consentToShareContact) {
      delete request.contactNumber;
      delete request.hospitalAddress;
      delete request.patientName;
    }
    request.donorResponse = ownResponse?.responseStatus || "pending";
    request.canSeeRequesterContact = acceptedAndSelected && request.consentToShareContact;
  }
  const appointmentFilter = { requestId: request._id };
  if (donor) appointmentFilter.donorId = donor._id;
  else if (requester && request.selectedDonors?.length) appointmentFilter.donorId = { $in: request.selectedDonors };
  const appointment = donor || requester
    ? await Appointment.findOne(appointmentFilter).sort({ updatedAt: -1 }).lean()
    : null;
  const donationFilter = { requestId: request._id };
  if (donor) donationFilter.donorId = donor._id;
  else if (requester && request.selectedDonors?.length) donationFilter.donorId = { $in: request.selectedDonors };
  const donation = donor || requester ? await Donation.findOne(donationFilter).sort({ updatedAt: -1 }).select("donorId requestId donationDate donationStatus verificationStatus donorConfirmed requesterConfirmed unitsDonated").lean() : null;
  const canReportDonation = Boolean(donor && appointment?.status === "Confirmed" && appointment.confirmedDate && appointment.confirmedDate <= new Date());
  return res.json({ request, appointment: appointment || undefined, donation: donation || undefined, canReportDonation });
};

exports.getResponses = async (req, res) => {
  const request = await BloodRequest.findById(req.params.id);
  if (!request) return res.status(404).json({ message: "Request not found" });
  const donor = hasRole(req.user, "donor") ? await Donor.findOne({ user: req.user._id }).select("_id") : null;
  if (!isOwner(request, req.user) && (!donor || !request.matchedDonors.some(id => id.equals(donor._id)))) return res.status(403).json({ message: "Access denied" });
  const responses = await DonorResponse.find({ requestId: request._id }).populate("donorId", "fullName donorId bloodGroup city profileImage phone consentToContact").lean();
  const visible = responses.map(item => {
    const output = { ...item };
    if (!isOwner(request, req.user) || item.responseStatus !== "accepted" || !(request.selectedDonors || []).some(id => String(id) === String(item.donorId?._id)) || !item.donorId?.consentToContact) delete output.donorId?.phone;
    if (output.donorId) delete output.donorId.consentToContact;
    return output;
  });
  return res.json({ responses: visible });
};

exports.selectDonor = async (req, res) => {
  const request = await BloodRequest.findById(req.params.id);
  if (!request) return res.status(404).json({ message: "Request not found" });
  if (!isOwner(request, req.user)) return res.status(403).json({ message: "Only the requester can select a donor" });
  if (!activeStatuses.includes(request.status)) return res.status(409).json({ message: "This request is no longer active" });
  const donorId = String(req.body.donorId || "");
  const response = await DonorResponse.findOne({ requestId: request._id, donorId, responseStatus: "accepted" });
  if (!response) return res.status(400).json({ message: "Only a donor who accepted this request can be selected" });
  if (!request.selectedDonors.some(id => String(id) === donorId)) {
    if (request.selectedDonors.length >= request.units) return res.status(409).json({ message: "The requested units already have enough selected donors" });
    request.selectedDonors.push(response.donorId);
    await request.save();
    await logActivity(req.user._id, "request.donor_selected", "BloodRequest", request._id, { donorId });
  }
  const donor = await Donor.findById(response.donorId).select("user");
  if (donor?.user) await createNotification(req, {
    recipient: donor.user,
    request,
    title: "Requester selected your response",
    message: `You have been selected to coordinate request ${request.requestId}.`,
    type: "response",
    dedupeKey: `selected:${request._id}:${donor._id}`
  });
  return res.json({ request });
};

exports.updateStatus = async (req, res) => {
  const allowed = ["Pending", "Donor Contacted", "Accepted", "Cancelled", "Expired"];
  if (!allowed.includes(req.body.status)) return res.status(400).json({ message: "Invalid request status" });
  const request = await BloodRequest.findById(req.params.id);
  if (!request) return res.status(404).json({ message: "Request not found" });
  if (req.user.role !== "admin") {
    if (request.requester.toString() !== req.user._id.toString()) return res.status(403).json({ message: "Access denied" });
    if (req.body.status !== "Cancelled") return res.status(403).json({ message: "Only administrators can change a request status" });
  }
  request.status = req.body.status;
  await request.save();
  const donorUsers = await Donor.find({ _id: { $in: request.matchedDonors } }).distinct("user");
  const recipients = [...new Set([request.requester, ...donorUsers].filter(Boolean).map(String))];
  await Promise.all(recipients.map(recipient => createNotification(req, {
    recipient,
    request,
    title: "Blood request status updated",
    message: `Request ${request.requestId} status changed to ${request.status}.`,
    type: "response",
    dedupeKey: `status:${request._id}:${request.status}:${request.updatedAt.getTime()}:${recipient}`
  })));
  return res.json({ request });
};

exports.cancelRequest = async (req, res) => {
  const request = await BloodRequest.findById(req.params.id);
  if (!request) return res.status(404).json({ message: "Request not found" });
  if (!isOwner(request, req.user)) return res.status(403).json({ message: "Access denied" });
  if (["Fulfilled", "Completed", "Cancelled", "Expired"].includes(request.status)) return res.status(409).json({ message: "This request can no longer be cancelled" });
  request.status = "Cancelled";
  await request.save();
  await logActivity(req.user._id, "request.cancelled", "BloodRequest", request._id);
  const donorUsers = await Donor.find({ _id: { $in: request.matchedDonors } }).distinct("user");
  await Promise.all(donorUsers.filter(Boolean).map(userId => createNotification(req, {
    recipient: userId, request, title: "Blood request cancelled",
    message: `Request ${request.requestId} has been cancelled by the requester.`,
    type: "request", dedupeKey: `cancelled:${request._id}:${userId}`
  })));
  return res.json({ request });
};

exports.respondToRequest = async (req, res) => {
  const { response } = req.body;
  if (!["accepted", "declined"].includes(response)) return res.status(400).json({ message: "Response must be accepted or declined" });
  const donor = hasRole(req.user, "donor")
    ? await Donor.findOne({ user: req.user._id }).select("_id user consentToReceiveRequests consentToReceiveEmergency verificationStatus available")
    : null;
  if (!donor) return res.status(404).json({ message: "Donor profile not found" });
  const request = await BloodRequest.findById(req.params.id);
  if (!request || !request.matchedDonors.some(id => id.equals(donor._id))) return res.status(404).json({ message: "Matching request not found" });
  if (!activeStatuses.includes(request.status)) return res.status(409).json({ message: "This request is no longer active" });
  const consentField = request.requestType === "EMERGENCY" ? "consentToReceiveEmergency" : "consentToReceiveRequests";
  if (response === "accepted" && !donor[consentField]) return res.status(403).json({ message: "You have opted out of this type of request" });
  if (response === "accepted" && (!donor.available || donor.verificationStatus !== "verified")) return res.status(403).json({ message: "Only available, verified donors can accept requests" });
  const reason = String(req.body.reason || "").trim();
  const existing = request.responses.find(item => item.donor.equals(donor._id));
  if (existing) {
    existing.status = response;
    existing.reason = reason;
    existing.respondedAt = new Date();
  } else request.responses.push({ donor: donor._id, status: response, reason, respondedAt: new Date() });
  await DonorResponse.findOneAndUpdate(
    { requestId: request._id, donorId: donor._id },
    { $set: { responseStatus: response, responseDate: new Date(), reason } },
    { upsert: true, returnDocument: "after", runValidators: true, setDefaultsOnInsert: true }
  );
  if (response === "accepted") request.status = "Accepted";
  else if (request.responses.every(item => item.status === "declined")) request.status = "Pending";
  await request.save();
  await logActivity(req.user._id, `request.${response}`, "BloodRequest", request._id, { donorId: donor._id });
  await Notification.updateMany({ recipient: req.user._id, bloodRequest: request._id }, { $set: { read: true, isRead: true } });
  await createNotification(req, {
    recipient: request.requester,
    request,
    title: response === "accepted" ? "Donor accepted your request" : "Donor response update",
    message: response === "accepted" ? `A verified donor accepted request ${request.requestId}.` : `A potential donor declined request ${request.requestId}.`,
    type: "response",
    dedupeKey: `response:${request._id}:${donor._id}:${response}`
  });
  return res.json({ request, message: "Response recorded. Hospital confirmation is still required." });
};
