const mongoose = require("mongoose");
const notificationSchema = new mongoose.Schema({
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  title: { type: String, required: true },
  message: { type: String, required: true },
  type: { type: String, enum: ["request","response","system"], default: "system" },
  notificationType: { type: String, enum: ["request","response","system","account","verification"], default: "system" },
  read: { type: Boolean, default: false },
  isRead: { type: Boolean, default: false },
  bloodRequest: { type: mongoose.Schema.Types.ObjectId, ref: "BloodRequest" },
  dedupeKey: { type: String, unique: true, sparse: true, select: false }
}, { timestamps: true, collection: "notifications" });
notificationSchema.index({ recipient:1, createdAt:-1 });
module.exports = mongoose.model("Notification", notificationSchema);
