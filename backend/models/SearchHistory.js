const mongoose = require("mongoose");

const searchHistorySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  bloodGroup: { type: String, enum: ["A+","A-","B+","B-","AB+","AB-","O+","O-",""], default: "" },
  city: { type: String, trim: true, default: "" },
  district: { type: String, trim: true, default: "" },
  state: { type: String, trim: true, default: "" },
  filters: { type: mongoose.Schema.Types.Mixed, default: {} },
  resultCount: { type: Number, min: 0, required: true },
  searchedAt: { type: Date, default: Date.now, index: true }
}, { timestamps: true, collection: "searchhistories" });

searchHistorySchema.index({ userId: 1, searchedAt: -1 });
module.exports = mongoose.model("SearchHistory", searchHistorySchema);
