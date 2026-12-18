const mongoose = require("mongoose");

const appointmentSchema = new mongoose.Schema({
  requestId: { type: mongoose.Schema.Types.ObjectId, ref: "BloodRequest", required: true, index: true },
  donorId: { type: mongoose.Schema.Types.ObjectId, ref: "Donor", required: true, index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  hospitalName: { type: String, required: true },
  proposedDate: { type: Date, required: true },
  confirmedDate: { type: Date },
  proposedTime: { type: String, default: "" },
  notes: { type: String, maxlength: 1000, default: "" },
  status: {
    type: String,
    enum: ["Proposed", "Awaiting Confirmation", "Confirmed", "Reschedule Requested", "Rescheduled", "Cancelled", "Completed", "Missed"],
    default: "Proposed",
    index: true
  },
  proposedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  rescheduleHistory: [{
    date: { type: Date, required: true },
    time: { type: String, default: "" },
    notes: { type: String, default: "" },
    proposedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    proposedAt: { type: Date, default: Date.now },
    status: { type: String, enum: ["proposed", "confirmed", "rejected", "cancelled"], default: "proposed" }
  }]
}, { timestamps: true, collection: "appointments" });

appointmentSchema.index({ donorId: 1, proposedDate: 1, status: 1 });
module.exports = mongoose.model("Appointment", appointmentSchema);
