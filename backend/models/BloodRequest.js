const mongoose = require("mongoose");
const crypto = require("crypto");
const bloodRequestSchema = new mongoose.Schema({
  requester: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  requestId: { type:String, unique:true, index:true, default:()=>`BL-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}` },
  patientName: { type: String, required: true },
  bloodGroup: { type: String, required: true, enum: ["A+","A-","B+","B-","AB+","AB-","O+","O-"] },
  units: { type: Number, required: true, min: 1 },
  requestType: { type: String, enum: ["GENERAL","EMERGENCY"], default: "GENERAL", index: true },
  hospitalName: { type: String, required: true },
  hospitalAddress: { type: String, required: true },
  city: { type: String, required: true },
  district: { type: String, default: "" },
  state: { type: String, default: "" },
  contactNumber: { type: String, required: true },
  consentToShareContact: { type: Boolean, default: false },
  requiredDate: { type: Date, required: true },
  preferredTime: { type: String, default: "" },
  priority: { type: String, enum: ["Normal","Urgent","Critical"], default: "Normal" },
  additionalInfo: String,
  status: { type: String, enum: ["Pending","Donor Contacted","Accepted","Fulfilled","Cancelled","Expired","Matching","Completed"], default: "Pending", index:true },
  matchedDonors: [{ type: mongoose.Schema.Types.ObjectId, ref: "Donor" }],
  selectedDonors: [{ type: mongoose.Schema.Types.ObjectId, ref: "Donor" }],
  responses: [{
    donor: { type: mongoose.Schema.Types.ObjectId, ref: "Donor" },
    status: { type: String, enum:["accepted","declined"] },
    reason: { type: String, maxlength: 500 },
    respondedAt: { type:Date, default:Date.now }
  }]
}, { timestamps: true, collection: "bloodrequests" });
module.exports = mongoose.model("BloodRequest", bloodRequestSchema);
