const mongoose = require("mongoose");

const donorResponseSchema = new mongoose.Schema({
  requestId: { type: mongoose.Schema.Types.ObjectId, ref: "BloodRequest", required: true, index: true },
  donorId: { type: mongoose.Schema.Types.ObjectId, ref: "Donor", required: true, index: true },
  responseStatus: { type: String, enum: ["accepted", "declined"], required: true },
  responseDate: { type: Date, default: Date.now },
  reason: { type: String, trim: true, maxlength: 500, default: "" }
}, { timestamps: true, collection: "donorresponses" });

donorResponseSchema.index({ requestId: 1, donorId: 1 }, { unique: true });
module.exports = mongoose.model("DonorResponse", donorResponseSchema);
