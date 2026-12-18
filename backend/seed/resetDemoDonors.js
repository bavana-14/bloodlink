require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });
const mongoose = require("mongoose");
const Donor = require("../models/Donor");
async function reset() {
  if (!process.env.MONGO_URI) throw new Error("MONGO_URI is required. Set it in backend/.env.");
  await mongoose.connect(process.env.MONGO_URI);
  const result = await Donor.deleteMany({ isDemo:true });
  console.log(`Reset demo donors: ${result.deletedCount} records removed. Real registrations were preserved.`);
  await mongoose.disconnect();
}
reset().catch(error => { console.error(error.message); process.exit(1); });
