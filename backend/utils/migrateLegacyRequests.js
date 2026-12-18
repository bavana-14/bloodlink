const BloodRequest = require("../models/BloodRequest");
const DonorResponse = require("../models/DonorResponse");

module.exports = async function migrateLegacyRequests() {
  await BloodRequest.updateMany(
    { requestType: { $exists: false } },
    { $set: { requestType: "EMERGENCY" } }
  );
  const legacyRequests = await BloodRequest.find({ responses: { $exists: true, $ne: [] } }).select("_id responses").lean();
  for (const request of legacyRequests) {
    for (const response of request.responses) {
      if (!response.donor || !["accepted", "declined"].includes(response.status)) continue;
      await DonorResponse.updateOne(
        { requestId: request._id, donorId: response.donor },
        { $setOnInsert: { responseStatus: response.status, responseDate: response.respondedAt || new Date(), reason: response.reason || "" } },
        { upsert: true }
      );
    }
  }
};
