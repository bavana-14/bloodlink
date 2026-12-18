const Donor=require("../models/Donor");
const BloodRequest=require("../models/BloodRequest");
exports.publicStats=async(req,res)=>{
  try{
    const [donors,availableDonors,requests,fulfilledRequests,cities]=await Promise.all([
      Donor.countDocuments(),Donor.countDocuments({available:true,verificationStatus:"verified"}),
      BloodRequest.countDocuments(),BloodRequest.countDocuments({status:"Fulfilled"}),
      Donor.distinct("city")
    ]);
    return res.json({stats:{donors,availableDonors,requests,fulfilledRequests,citiesCovered:cities.length}});
  }catch(error){return res.status(503).json({message:"Statistics are temporarily unavailable"});}
};
