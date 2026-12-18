const mongoose = require("mongoose");
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
  fullName: { type: String, trim: true, maxlength: 100 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, match: [/^\S+@\S+\.\S+$/, "Invalid email address"] },
  phone: { type: String, required: true, match: [/^[+0-9 ()-]{7,20}$/, "Invalid phone number"] },
  password: { type: String, required: true, select: false },
  profileImage: { type: String, default: "" },
  city: String,
  district: String,
  state: String,
  address: String,
  contactPreferences: { type: mongoose.Schema.Types.Mixed, default: {} },
  role: { type: String, enum: ["user", "requester", "donor", "both", "admin"], default: "user" },
  suspended: { type: Boolean, default: false }
}, { timestamps: true, collection: "users" });
module.exports = mongoose.model("User", userSchema);
