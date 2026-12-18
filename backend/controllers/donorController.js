const Donor = require("../models/Donor");
const SearchHistory = require("../models/SearchHistory");
exports.registerDonor = async (req, res) => {
  try {
    const fullName=req.body.fullName||req.body.name;
    const coordinates=Array.isArray(req.body.coordinates)&&req.body.coordinates.length===2
      ? req.body.coordinates
      : [Number(req.body.longitude)||0,Number(req.body.latitude)||0];
    const generatedId=`DNR-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2,7).toUpperCase()}`;
    const duplicate = await Donor.findOne({ email:(req.body.email||req.user.email).toLowerCase() });
    if (duplicate) return res.status(409).json({ message:"A donor is already registered with this email" });
    const donor = await Donor.create({
      ...req.body,
      user:req.user._id,
      fullName,
      name:fullName,
      donorId:generatedId,
      email:req.body.email || req.user.email,
      location:req.body.location?.coordinates ? req.body.location : {type:"Point",coordinates},
      verificationStatus:"pending",
      verified:false,
      isDemo:false
    });
    res.status(201).json({ donor });
  } catch (error) { res.status(400).json({ message:error.message }); }
};
exports.getDonors = async (req, res) => {
  try {
    const { bloodGroup, city, district, state, availability, available, verificationStatus, longitude, latitude, radiusKm, page=1 } = req.query;
    const requestedLimit=Number(req.query.limit||12);
    const pageNumber=Number(page);
    if (!Number.isInteger(pageNumber)||pageNumber<1||!Number.isInteger(requestedLimit)||requestedLimit<1) {
      return res.status(400).json({message:"Page and limit must be positive integers"});
    }
    if (availability && !["available","unavailable","true","false"].includes(String(availability).toLowerCase())) {
      return res.status(400).json({message:"Availability must be available or unavailable"});
    }
    if (available !== undefined && !["true","false"].includes(String(available).toLowerCase())) {
      return res.status(400).json({message:"Available must be true or false"});
    }
    if (bloodGroup && !["A+","A-","B+","B-","AB+","AB-","O+","O-"].includes(bloodGroup)) {
      return res.status(400).json({message:"Invalid blood group"});
    }
    if (verificationStatus && !["pending","verified","rejected","suspended"].includes(verificationStatus)) {
      return res.status(400).json({message:"Invalid verification status"});
    }
    const filter = {
      available:true,
      verificationStatus:verificationStatus || "verified"
    };
    if (bloodGroup) filter.bloodGroup = bloodGroup;
    const safeRegex=value=>new RegExp(value.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),"i");
    if (city) filter.city = safeRegex(String(city).trim());
    if (district) filter.district = safeRegex(String(district).trim());
    if (state) filter.state = safeRegex(String(state).trim());
    if (["unavailable","false"].includes(String(availability).toLowerCase()) || String(available).toLowerCase() === "false") filter.available = false;
    if (["available","true"].includes(String(availability).toLowerCase()) || String(available).toLowerCase() === "true") filter.available = true;
    const limit=Math.min(requestedLimit,100);
    const skip = (pageNumber-1)*limit;
    let query = Donor.find(filter);
    if (longitude && latitude && radiusKm) {
      filter.location = { $near:{ $geometry:{ type:"Point",coordinates:[Number(longitude),Number(latitude)] }, $maxDistance:Number(radiusKm)*1000 } };
      query = Donor.find(filter);
    }
    const [donors,total] = await Promise.all([
      query.select("fullName name donorId age bloodGroup gender city district state available verified verificationStatus profileImage consentToContact consentToShare lastDonationDate isDemo").skip(skip).limit(limit).sort({ verified:-1, createdAt:-1 }),
      Donor.countDocuments(filter)
    ]);
    const safeDonors=donors.map(d=>{
      const publicDonor=d.toObject();
      delete publicDonor.location;
      if (!d.consentToContact) { delete publicDonor.phone; delete publicDonor.email; }
      return publicDonor;
    });
    if (req.user) {
      await SearchHistory.create({
        userId: req.user._id,
        bloodGroup: bloodGroup || "",
        city: city || "",
        district: district || "",
        state: state || "",
        filters: { availability: availability || "", verificationStatus: "verified", radiusKm: radiusKm || "" },
        resultCount: total
      });
    }
    res.json({ donors:safeDonors, pagination:{ page:pageNumber, pages:Math.ceil(total/limit), total } });
  } catch (error) {
    res.status(503).json({ message: "Database is temporarily unavailable." });
  }
};
exports.searchDonors = async (req,res) => exports.getDonors(req,res);
exports.getDonor = async (req,res) => {
  const donor=await Donor.findOne({
    _id:req.params.id,
    available:true,
    verificationStatus:"verified",
    consentToReceiveRequests:true
  }).select("fullName name donorId age bloodGroup gender city district state available verified verificationStatus profileImage lastDonationDate isDemo consentToContact");
  if(!donor) return res.status(404).json({message:"Donor not found"});
  return res.json({donor});
};
exports.getMyDonor = async (req,res) => {
  const donor=await Donor.findOne({user:req.user._id});
  if(!donor) return res.status(404).json({message:"Donor profile not found"});
  return res.json({donor});
};
exports.updateDonor = async (req,res) => {
  const donor=await Donor.findOne({user:req.user._id});
  if(!donor) return res.status(404).json({message:"Donor profile not found"});
  const fields=["fullName","age","gender","phone","state","district","city","address","lastDonationDate","profileImage","available","consentToContact","consentToShare","consentToReceiveRequests","consentToReceiveEmergency","bloodGroup"];
  const bloodGroupChanged=req.body.bloodGroup && req.body.bloodGroup!==donor.bloodGroup;
  for(const field of fields) if(req.body[field]!==undefined) donor[field]=req.body[field];
  if(bloodGroupChanged){donor.verificationStatus="pending";donor.verified=false;}
  donor.name=donor.fullName;
  try { await donor.save(); return res.json({donor}); }
  catch(error) { return res.status(400).json({message:error.message}); }
};
exports.setAvailability = async (req,res) => {
  if(typeof req.body.available!=="boolean") return res.status(400).json({message:"Availability must be true or false"});
  const donor = await Donor.findOneAndUpdate({ user:req.user._id }, { available:req.body.available }, { returnDocument:"after", runValidators:true });
  if (!donor) return res.status(404).json({ message:"Donor profile not found" });
  res.json({ donor });
};
