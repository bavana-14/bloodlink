const mongoose = require("mongoose");

const activityLogSchema = new mongoose.Schema({
  actorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  action: { type: String, required: true, trim: true, maxlength: 120 },
  resourceType: { type: String, required: true, trim: true, maxlength: 80 },
  resourceId: { type: mongoose.Schema.Types.ObjectId },
  details: { type: mongoose.Schema.Types.Mixed, default: {} }
}, { timestamps: true, collection: "activitylogs" });

activityLogSchema.index({ createdAt: -1 });
module.exports = mongoose.model("ActivityLog", activityLogSchema);
