const Donor = require("../models/Donor");
const BloodRequest = require("../models/BloodRequest");
const DonorResponse = require("../models/DonorResponse");
const Appointment = require("../models/Appointment");
const Donation = require("../models/Donation");
const Notification = require("../models/Notification");
const SearchHistory = require("../models/SearchHistory");
const { hasRole } = require("../middleware/auth");

async function requesterStats(userId, unreadFilter) {
  const requestIds = await BloodRequest.find({ requester: userId }).distinct("_id");
  const [registeredDonors, totalSearches, totalRequests, pendingRequests, acceptedResponses,
    rejectedResponses, matchedDonors, completedDonations, upcomingAppointments, unreadNotifications] = await Promise.all([
    Donor.countDocuments({ verificationStatus: "verified", available: true }),
    SearchHistory.countDocuments({ userId }),
    BloodRequest.countDocuments({ requester: userId }),
    BloodRequest.countDocuments({ requester: userId, status: { $in: ["Pending", "Donor Contacted", "Matching"] } }),
    DonorResponse.countDocuments({ requestId: { $in: requestIds }, responseStatus: "accepted" }),
    DonorResponse.countDocuments({ requestId: { $in: requestIds }, responseStatus: "declined" }),
    BloodRequest.aggregate([
      { $match: { requester: userId } },
      { $group: { _id: null, count: { $sum: { $size: { $ifNull: ["$matchedDonors", []] } } } } }
    ]).then(rows => rows[0]?.count || 0),
    Donation.countDocuments({ userId, verificationStatus: "verified", donationStatus: "completed" }),
    Appointment.countDocuments({ userId, status: "Confirmed", confirmedDate: { $gte: new Date() } }),
    Notification.countDocuments(unreadFilter)
  ]);
  return {
    registeredDonors,
    totalSearches,
    totalRequests,
    pendingRequests,
    acceptedResponses,
    rejectedResponses,
    matchedDonors,
    completedDonations,
    upcomingAppointments,
    unreadNotifications
  };
}

async function donorStats(userId, unreadFilter) {
  const donor = await Donor.findOne({ user: userId }).select("_id fullName bloodGroup city state district verificationStatus available consentToContact");
  if (!donor) {
    return {
      donor: null,
      stats: {
        receivedRequests: 0,
        pendingRequests: 0,
        acceptedRequests: 0,
        declinedRequests: 0,
        upcomingAppointments: 0,
        completedDonations: 0,
        unreadNotifications: await Notification.countDocuments(unreadFilter)
      }
    };
  }

  const now = new Date();
  const respondedRequestIds = await DonorResponse.find({ donorId: donor._id }).distinct("requestId");
  const [receivedRequests, pendingRequests, acceptedRequests, declinedRequests,
    upcomingAppointments, completedDonations, unreadNotifications] = await Promise.all([
    BloodRequest.countDocuments({ matchedDonors: donor._id }),
    BloodRequest.countDocuments({ matchedDonors: donor._id, _id: { $nin: respondedRequestIds } }),
    DonorResponse.countDocuments({ donorId: donor._id, responseStatus: "accepted" }),
    DonorResponse.countDocuments({ donorId: donor._id, responseStatus: "declined" }),
    Appointment.countDocuments({ donorId: donor._id, status: "Confirmed", confirmedDate: { $gte: now } }),
    Donation.countDocuments({ donorId: donor._id, verificationStatus: "verified", donationStatus: "completed" }),
    Notification.countDocuments(unreadFilter)
  ]);
  return {
    donor,
    stats: { receivedRequests, pendingRequests, acceptedRequests, declinedRequests, upcomingAppointments, completedDonations, unreadNotifications }
  };
}

exports.getDashboard = async (req, res) => {
  const user = req.user;
  const unreadFilter = {
    $and: [
      { $or: [{ recipient: user._id }, { userId: user._id }] },
      { $or: [{ read: false }, { isRead: false }] }
    ]
  };
  const requesterAccount = hasRole(user, "requester");
  const donorAccount = hasRole(user, "donor");
  if (!requesterAccount && !donorAccount) return res.status(403).json({ message: "Dashboard is unavailable for this account" });

  const [requester, donor] = await Promise.all([
    requesterAccount ? requesterStats(user._id, unreadFilter) : null,
    donorAccount ? donorStats(user._id, unreadFilter) : null
  ]);

  if (user.role === "both") {
    return res.json({
      donor: donor.donor,
      requesterStats: requester,
      donorStats: donor.stats,
      stats: requester
    });
  }
  if (donorAccount) return res.json({ donor: donor.donor, stats: donor.stats });
  return res.json({ stats: requester });
};
