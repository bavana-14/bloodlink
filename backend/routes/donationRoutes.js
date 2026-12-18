const router = require("express").Router();
const { protect, authorize } = require("../middleware/auth");
const Donation = require("../models/Donation");
const Donor = require("../models/Donor");
const BloodRequest = require("../models/BloodRequest");
const DonorResponse = require("../models/DonorResponse");
const Appointment = require("../models/Appointment");
const Notification = require("../models/Notification");
const logActivity = require("../utils/auditLog");
const { hasRole } = require("../middleware/auth");

router.use(protect);

router.get("/history", async (req, res) => {
  let filter = {};
  if (hasRole(req.user, "donor")) {
    const donor = await Donor.findOne({ user: req.user._id }).select("_id");
    if (!donor && req.user.role === "donor") return res.status(404).json({ message: "Donor profile not found" });
    filter = req.user.role === "both" && donor
      ? { $or: [{ donorId: donor._id }, { userId: req.user._id }] }
      : donor ? { donorId: donor._id } : { userId: req.user._id };
  } else if (req.user.role !== "admin") filter.userId = req.user._id;
  const donations = await Donation.find(filter).populate("donorId", "fullName donorId bloodGroup").populate("requestId", "requestId bloodGroup").sort({ donationDate: -1 });
  return res.json({ donations });
});

router.get("/history/:donorId", async (req, res) => {
  if (req.user.role !== "admin") {
    const donor = await Donor.findOne({ user: req.user._id }).select("_id");
    if (!donor || donor._id.toString() !== req.params.donorId) return res.status(403).json({ message: "Access denied" });
  }
  return res.json({ donations: await Donation.find({ donorId: req.params.donorId }).sort({ donationDate: -1 }) });
});

router.get("/", authorize("admin"), async (req, res) => res.json({
  donations: await Donation.find().populate("donorId", "fullName donorId bloodGroup").populate("requestId", "requestId").populate("userId", "name fullName").sort({ createdAt: -1 })
}));

router.post("/", async (req, res) => {
  if (req.user.role === "admin") {
    try {
      const donation = await Donation.create({
        donorId: req.body.donorId, requestId: req.body.requestId, userId: req.body.userId,
        donationDate: req.body.donationDate, hospitalName: req.body.hospitalName,
        unitsDonated: req.body.unitsDonated, donationStatus: "scheduled", verificationStatus: "pending"
      });
      await logActivity(req.user._id, "donation.scheduled_by_admin", "Donation", donation._id, { requestId: donation.requestId, donorId: donation.donorId });
      return res.status(201).json({ donation });
    } catch (error) { return res.status(400).json({ message: error.message }); }
  }
  if (!hasRole(req.user, "donor")) return res.status(403).json({ message: "Only the matched donor can confirm a donation" });
  const donor = await Donor.findOne({ user: req.user._id }).select("_id");
  if (!donor) return res.status(404).json({ message: "Donor profile not found" });
  const request = await BloodRequest.findById(req.body.requestId);
  if (!request || !(request.selectedDonors || []).some(id => id.equals(donor._id))) return res.status(404).json({ message: "Selected request not found" });
  const response = await DonorResponse.findOne({ requestId: request._id, donorId: donor._id, responseStatus: "accepted" });
  if (!response) return res.status(403).json({ message: "An accepted donor response is required" });
  const appointment = await Appointment.findOne({ requestId: request._id, donorId: donor._id, status: "Confirmed" }).sort({ confirmedDate: -1 });
  if (!appointment) return res.status(409).json({ message: "A confirmed appointment is required before reporting a donation" });
  const donationDate = new Date(req.body.donationDate || Date.now());
  if (Number.isNaN(donationDate.getTime()) || donationDate > new Date() || donationDate < appointment.confirmedDate) return res.status(400).json({ message: "Donation date must fall on or after the confirmed appointment and cannot be in the future" });
  if (await Donation.exists({ requestId: request._id, donorId: donor._id })) return res.status(409).json({ message: "A donation record already exists for this request and donor" });
  const unitsDonated = Number(req.body.unitsDonated || 1);
  if (!Number.isInteger(unitsDonated) || unitsDonated < 1 || unitsDonated > request.units) return res.status(400).json({ message: "Units donated must be a positive whole number no greater than the request" });
  const existingUnits = await Donation.aggregate([{ $match: { requestId: request._id, donationStatus: { $nin: ["cancelled", "rejected"] } } }, { $group: { _id: null, units: { $sum: "$unitsDonated" } } }]);
  if ((existingUnits[0]?.units || 0) + unitsDonated > request.units) return res.status(409).json({ message: "This request already has enough reported donation units" });
  const donation = await Donation.create({
    donorId: donor._id, requestId: request._id, userId: request.requester,
    donationDate, hospitalName: request.hospitalName, unitsDonated,
    donationStatus: "completion_pending", verificationStatus: "pending", donorConfirmed: true
  });
  await logActivity(req.user._id, "donation.completion_reported", "Donation", donation._id, { requestId: request._id, donorId: donor._id });
  const notification = await Notification.create({
    recipient: request.requester, userId: request.requester, title: "Donation confirmation needed",
    message: `The donor reported completing the donation for request ${request.requestId}. Please confirm the interaction.`,
    type: "response", notificationType: "response", bloodRequest: request._id
  });
  req.app.get("io")?.to(String(request.requester)).emit("notification", notification);
  return res.status(201).json({ donation, message: "Completion reported; requester confirmation and administrator verification are still required." });
});

router.patch("/:id/confirm-completion", async (req, res) => {
  const donation = await Donation.findById(req.params.id);
  if (!donation) return res.status(404).json({ message: "Donation record not found" });
  if (String(donation.userId) !== String(req.user._id) && req.user.role !== "admin") return res.status(403).json({ message: "Only the requester can confirm this donation interaction" });
  if (!donation.donorConfirmed) return res.status(409).json({ message: "The donor has not reported completion yet" });
  donation.requesterConfirmed = true;
  await donation.save();
  await logActivity(req.user._id, "donation.requester_confirmed", "Donation", donation._id, { requestId: donation.requestId });
  const donor = await Donor.findById(donation.donorId).select("user");
  if (donor?.user) {
    const notification = await Notification.create({ recipient: donor.user, userId: donor.user, title: "Requester confirmed donation", message: "The requester confirmed the donation interaction. An administrator must still verify it.", type: "response", notificationType: "response", bloodRequest: donation.requestId });
    req.app.get("io")?.to(String(donor.user)).emit("notification", notification);
  }
  return res.json({ donation, message: "Requester confirmation saved. Administrator verification is still required." });
});

router.patch("/:id/verify", authorize("admin"), async (req, res) => {
  const status = req.body.verificationStatus;
  if (!["verified", "rejected"].includes(status)) return res.status(400).json({ message: "Verification status must be verified or rejected" });
  const donation = await Donation.findById(req.params.id);
  if (!donation) return res.status(404).json({ message: "Donation not found" });
  if (status === "verified" && (!donation.donorConfirmed || !donation.requesterConfirmed)) return res.status(409).json({ message: "Both donor and requester must confirm before verification" });
  donation.verificationStatus = status;
  donation.donationStatus = status === "verified" ? "completed" : "rejected";
  await donation.save();
  await logActivity(req.user._id, `donation.${status}`, "Donation", donation._id, { requestId: donation.requestId });
  if (status === "verified") {
    const totals = await Donation.aggregate([{ $match: { requestId: donation.requestId, verificationStatus: "verified", donationStatus: "completed" } }, { $group: { _id: null, units: { $sum: "$unitsDonated" } } }]);
    const request = await BloodRequest.findById(donation.requestId);
    if (request && (totals[0]?.units || 0) >= request.units) {
      request.status = "Fulfilled";
      await request.save();
    }
  }
  return res.json({ donation });
});

module.exports = router;
