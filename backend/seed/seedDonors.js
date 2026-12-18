require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });
const mongoose = require("mongoose");
const Donor = require("../models/Donor");

const cities = [
  ["Chennai","Chennai","Tamil Nadu",[80.2707,13.0827]],
  ["Cuddalore","Cuddalore","Tamil Nadu",[79.7718,11.7480]],
  ["Coimbatore","Coimbatore","Tamil Nadu",[76.9558,11.0168]],
  ["Madurai","Madurai","Tamil Nadu",[78.1198,9.9252]],
  ["Salem","Salem","Tamil Nadu",[78.1460,11.6643]],
  ["Tiruchirappalli","Tiruchirappalli","Tamil Nadu",[78.7047,10.7905]],
  ["Bengaluru","Bengaluru Urban","Karnataka",[77.5946,12.9716]],
  ["Hyderabad","Hyderabad","Telangana",[78.4867,17.3850]],
  ["Kochi","Ernakulam","Kerala",[76.2673,9.9312]],
  ["Mumbai","Mumbai","Maharashtra",[72.8777,19.0760]],
  ["Delhi","Central Delhi","Delhi",[77.2090,28.6139]],
  ["Kolkata","Kolkata","West Bengal",[88.3639,22.5726]]
];
const names = ["Aarav","Ananya","Arjun","Diya","Ishaan","Kavya","Rohan","Meera","Vikram","Nila","Dev","Sara","Kiran","Lakshmi","Sanjay","Priya","Rahul","Aisha","Kabir","Divya"];
const distribution = { "A+":15,"A-":5,"B+":15,"B-":5,"AB+":10,"AB-":5,"O+":20,"O-":10 };

async function run() {
  if (!process.env.MONGO_URI) throw new Error("MONGO_URI is required. Set it in backend/.env.");
  await mongoose.connect(process.env.MONGO_URI);
  await Donor.createIndexes();
  let index = 0;
  const docs = [];
  for (const [bloodGroup,count] of Object.entries(distribution)) {
    for (let i=0;i<count;i++,index++) {
      const city = cities[index % cities.length];
      const age = 18 + ((index * 7) % 48);
      const last = new Date(2025, index % 12, 1 + (index % 27));
      docs.push({
        fullName: `${names[index % names.length]} ${names[(index + 7) % names.length]}`,
        name: `${names[index % names.length]} ${names[(index + 7) % names.length]}`,
        donorId: `DEMO-DNR-${String(index + 1).padStart(4,"0")}`,
        age, bloodGroup, gender: index % 3 === 0 ? "Female" : index % 3 === 1 ? "Male" : "Prefer not to say",
        email: `demo.donor${index + 1}@example.com`,
        phone: `+91 00000 ${String(index + 1).padStart(5,"0")}`,
        state: city[2], district: city[1], city: city[0],
        address: "Fictional demo address",
        location: { type:"Point", coordinates:[city[3][0] + (index % 5 - 2)*0.01, city[3][1] + (index % 7 - 3)*0.01] },
        lastDonationDate: last,
        available: index % 4 !== 0,
        verificationStatus: index % 5 === 0 ? "pending" : "verified",
        verified: index % 5 !== 0,
        profileImage: `https://ui-avatars.com/api/?name=${encodeURIComponent(names[index % names.length])}&background=${index%2?"FFE4E6":"DDD6FE"}&color=${index%2?"E11D48":"7C3AED"}`,
        consentToContact: index % 3 !== 0,
        consentToShare: index % 3 !== 0,
        isDemo: true
      });
    }
  }
  const operations = docs.map(doc => ({ updateOne:{ filter:{ donorId:doc.donorId }, update:{ $set:doc }, upsert:true } }));
  const result = await Donor.bulkWrite(operations);
  console.log(`Demo donor seed complete: ${result.upsertedCount} inserted; ${docs.length-result.upsertedCount} already existed; 85 intended.`);
  await mongoose.disconnect();
}
run().catch(async error => {
  console.error("Demo donor seed failed:",error.message);
  if (mongoose.connection.readyState) await mongoose.disconnect();
  process.exit(1);
});
