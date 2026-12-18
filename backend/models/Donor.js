const mongoose = require("mongoose");

const donorSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  fullName: { type: String, required: true, trim: true },
  name: { type: String, trim: true },
  donorId: { type: String, required: true, unique: true, index: true },
  age: { type: Number, required: true, min: 18, max: 65 },
  bloodGroup: { type: String, required: true, enum: ["A+","A-","B+","B-","AB+","AB-","O+","O-"], index: true },
  gender: { type: String, default: "Prefer not to say" },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true,
    match: [/^\S+@\S+\.\S+$/, "Invalid email address"] },
  phone: { type: String, required: true, match: [/^[+0-9 ()-]{7,20}$/, "Invalid phone number"] },
  state: { type: String, required: true, trim: true, index: true },
  district: { type: String, required: true, trim: true, index: true },
  city: { type: String, required: true, trim: true, index: true },
  address: { type: String, select: false },
  location: {
    type: { type: String, enum: ["Point"], required: true, default: "Point" },
    coordinates: { type: [Number], required: true, validate: {
      validator(value) { return value.length === 2 && value[0] >= -180 && value[0] <= 180 && value[1] >= -90 && value[1] <= 90; },
      message: "Coordinates must contain longitude and latitude"
    }}
  },
  lastDonationDate: Date,
  available: { type: Boolean, default: true, index: true },
  consentToReceiveRequests: { type: Boolean, default: false },
  consentToReceiveEmergency: { type: Boolean, default: false },
  verificationStatus: { type: String, enum: ["pending","verified","rejected","suspended"], default: "pending", index: true },
  verified: { type: Boolean, default: false },
  profileImage: { type: String, default: "" },
  consentToContact: { type: Boolean, default: false },
  consentToShare: { type: Boolean, default: false },
  isDemo: { type: Boolean, default: false, index: true }
}, { timestamps: true, collection: "donors" });

donorSchema.index({ location: "2dsphere" });
module.exports = mongoose.model("Donor", donorSchema);
