const mongoose = require("mongoose");
const donationSchema = new mongoose.Schema({
  donorId: { type: mongoose.Schema.Types.ObjectId, ref: "Donor", required: true },
  requestId: { type: mongoose.Schema.Types.ObjectId, ref: "BloodRequest" },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  donationDate: { type: Date, required: true, default: Date.now },
  hospitalName: { type: String, required: true },
  unitsDonated: { type: Number, required: true, min: 1 },
  donationStatus: { type: String, enum: ["scheduled","completion_pending","completed","cancelled","rejected"], default: "scheduled" },
  verificationStatus: { type: String, enum: ["pending","verified","rejected"], default: "pending" },
  donorConfirmed: { type: Boolean, default: false },
  requesterConfirmed: { type: Boolean, default: false }
}, { timestamps: true, collection: "donations" });
donationSchema.index({ requestId: 1, donorId: 1 }, { unique: true, partialFilterExpression: { requestId: { $type: "objectId" } } });
module.exports = mongoose.model("Donation", donationSchema);
