const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const getSecret = () => {
  if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is not configured");
  return process.env.JWT_SECRET;
};
const publicUser = user => ({
  id:user._id,
  name:user.name,
  fullName:user.fullName || user.name,
  email:user.email,
  phone:user.phone,
  role:user.role,
  city:user.city,
  district:user.district,
  state:user.state,
  address:user.address,
  contactPreferences:user.contactPreferences || {},
  profileImage:user.profileImage
});
const setToken = (res, user) => {
  const token = jwt.sign({ id:user._id }, getSecret(), { expiresIn:"7d" });
  res.cookie("token", token, {
    httpOnly:true,
    secure:process.env.NODE_ENV === "production",
    sameSite:"lax",
    path:"/",
    maxAge:7*24*60*60*1000
  });
};

exports.register = async (req, res) => {
  try {
    const name=String(req.body.fullName || req.body.name || "").trim();
    const email=String(req.body.email || "").trim().toLowerCase();
    const phone=String(req.body.phone || "").trim();
    const { password, city, district, state }=req.body;
    const role=String(req.body.accountType || req.body.role || "requester").trim().toLowerCase();
    if (!["user","requester","donor","both"].includes(role)) return res.status(400).json({ message:"Account type must be donor, requester, or both" });
    if (!name || !email || !phone || !password) return res.status(400).json({ message:"All required fields must be provided" });
    if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ message:"Enter a valid email address" });
    if (!/^[+0-9 ()-]{7,20}$/.test(phone)) return res.status(400).json({ message:"Enter a valid phone number" });
    if (typeof password !== "string" || password.length < 8) return res.status(400).json({ message:"Password must be at least 8 characters" });
    if (await User.findOne({ email })) return res.status(409).json({ message:"Email is already registered" });
    const user=await User.create({ name, fullName:name, email, phone, password:await bcrypt.hash(password,12), city, district, state, role });
    return res.status(201).json({ message:"Account created successfully. Please log in.", user:publicUser(user) });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message:"Email is already registered" });
    return res.status(400).json({ message:error.message });
  }
};

exports.login = async (req, res) => {
  try {
    const email=String(req.body.email || "").trim().toLowerCase();
    const { password }=req.body;
    if (!email || !password) return res.status(400).json({ message:"Email and password are required" });
    const user=await User.findOne({ email }).select("+password");
    if (!user || !(await bcrypt.compare(password,user.password))) return res.status(401).json({ message:"Invalid email or password" });
    setToken(res,user);
    return res.json({ user:publicUser(user) });
  } catch (error) { return res.status(500).json({ message:error.message }); }
};

exports.profile = async (req,res) => res.json({ user:publicUser(req.user) });

exports.session = async (req,res) => res.json({ user:req.user ? publicUser(req.user) : null });

exports.updateProfile = async (req,res) => {
  const allowed=["name","phone","city","district","state","address","contactPreferences","profileImage"];
  for (const key of allowed) if (req.body[key] !== undefined) req.user[key]=req.body[key];
  if (req.body.fullName !== undefined) {
    req.user.fullName=req.body.fullName;
    req.user.name=req.body.fullName;
  }
  try {
    await req.user.save();
    return res.json({ user:publicUser(req.user) });
  } catch (error) { return res.status(400).json({ message:error.message }); }
};

exports.changePassword = async (req,res) => {
  const {oldPassword,newPassword}=req.body;
  if(!oldPassword||!newPassword||newPassword.length<8)return res.status(400).json({message:"Provide your current password and a new password of at least 8 characters"});
  const user=await User.findById(req.user._id).select("+password");
  if(!user||!(await bcrypt.compare(oldPassword,user.password)))return res.status(401).json({message:"Current password is incorrect"});
  user.password=await bcrypt.hash(newPassword,12);
  await user.save();
  return res.json({message:"Password updated successfully."});
};

exports.logout = (req,res) => {
  res.clearCookie("token",{ httpOnly:true, secure:process.env.NODE_ENV === "production", sameSite:"lax", path:"/" });
  return res.json({ message:"Logged out successfully." });
};
