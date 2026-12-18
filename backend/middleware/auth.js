const jwt = require("jsonwebtoken");
const User = require("../models/User");
const hasRole = (user, requiredRole) => {
  const role = typeof user === "string" ? user : user?.role;
  if (requiredRole === "donor") return role === "donor" || role === "both";
  if (requiredRole === "user" || requiredRole === "requester") return ["user", "requester", "both"].includes(role);
  return role === requiredRole;
};
exports.protect = async (req, res, next) => {
  try {
    const token = req.cookies?.token || req.headers.authorization?.replace("Bearer ", "");
    if (!token) return res.status(401).json({ message: "Authentication required" });
    if (!process.env.JWT_SECRET) return res.status(500).json({ message:"Authentication is not configured" });
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id);
    if (!req.user) return res.status(401).json({ message: "User no longer exists" });
    if (req.user.suspended) return res.status(403).json({ message: "This account is suspended" });
    next();
  } catch (_) { res.status(401).json({ message: "Invalid or expired session" }); }
};
exports.optionalProtect = async (req, res, next) => {
  const token = req.cookies?.token || req.headers.authorization?.replace("Bearer ", "");
  if (!token) return next();
  try {
    if (!process.env.JWT_SECRET) return res.status(500).json({ message: "Authentication is not configured" });
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id);
    if (!req.user) return res.status(401).json({ message: "User no longer exists" });
    if (req.user.suspended) return res.status(403).json({ message: "This account is suspended" });
    return next();
  } catch (_) {
    return res.status(401).json({ message: "Invalid or expired session" });
  }
};
exports.authorize = (...roles) => (req, res, next) =>
  roles.some(role => hasRole(req.user, role)) ? next() : res.status(403).json({ message: "Access denied" });
exports.hasRole = hasRole;
