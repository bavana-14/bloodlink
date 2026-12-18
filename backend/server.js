require("dotenv").config();
const express = require("express");
const http = require("http");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
const { Server } = require("socket.io");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors:{ origin:process.env.FRONTEND_URL || "http://localhost:3000", credentials:true } });
app.set("io", io);

app.use(helmet());
app.use(cors({ origin:process.env.FRONTEND_URL || "http://localhost:3000", credentials:true }));
app.use(express.json({ limit:"1mb" }));
app.use(cookieParser());
app.use("/api/", rateLimit({ windowMs:15*60*1000, limit:300, standardHeaders:true, legacyHeaders:false }));

app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/donors", require("./routes/donorRoutes"));
app.use("/api/search-history", require("./routes/searchHistoryRoutes"));
app.use("/api/requests", require("./routes/requestRoutes"));
app.use("/api/donor", require("./routes/donorRequestRoutes"));
app.use("/api/appointments", require("./routes/appointmentRoutes"));
app.use("/api/notifications", require("./routes/notificationRoutes"));
app.use("/api/admin", require("./routes/adminRoutes"));
app.use("/api/donations", require("./routes/donationRoutes"));
app.use("/api/contact", require("./routes/contactRoutes"));
app.use("/api/stats", require("./routes/statsRoutes"));
app.use("/api/dashboard", require("./routes/dashboardRoutes"));

io.use(async (socket,next) => {
  try {
    const cookieHeader=socket.handshake.headers.cookie||"";
    const token=cookieHeader.split(";").map(value=>value.trim()).find(value=>value.startsWith("token="))?.slice(6);
    if (!token) return next(new Error("Authentication required"));
    if(!process.env.JWT_SECRET)return next(new Error("Authentication is not configured"));
    const decoded = jwt.verify(decodeURIComponent(token), process.env.JWT_SECRET);
    const user = await require("./models/User").findById(decoded.id).select("_id suspended");
    if (!user || user.suspended) return next(new Error("Account unavailable"));
    socket.data.userId = user._id.toString();
    next();
  } catch (_) { next(new Error("Invalid token")); }
});
io.on("connection", socket => socket.join(socket.data.userId));

app.use((err, req, res, next) => {
  const isClientError = err.name === "ValidationError" || err.name === "CastError" || err.code === 11000;
  const status = err.status || (isClientError ? 400 : 500);
  if (status >= 500) console.error("Request failed:", err.message);
  return res.status(status).json({ message: status >= 500 ? "Server error" : err.message });
});

async function start() {
  if (!process.env.MONGO_URI) throw new Error("MONGO_URI is required. Set it in backend/.env.");
  await mongoose.connect(process.env.MONGO_URI);
  console.log("MongoDB connected");
  await require("./utils/migrateLegacyRequests")();
  await Promise.all([
    require("./models/Donor").createIndexes(),
    require("./models/DonorResponse").createIndexes(),
    require("./models/Appointment").createIndexes(),
    require("./models/Donation").createIndexes(),
    require("./models/SearchHistory").createIndexes(),
    require("./models/ActivityLog").createIndexes(),
    require("./models/Notification").createIndexes()
  ]);
  const port = process.env.PORT || 5000;
  server.listen(port, () => console.log(`BloodLink API listening on port ${port}`));
}
start().catch(error => { console.error("Startup failed:", error.message); process.exit(1); });
