const User=require("../models/User");
const Donor=require("../models/Donor");
const BloodRequest=require("../models/BloodRequest");
const Donation=require("../models/Donation");
const Appointment=require("../models/Appointment");
const DonorResponse=require("../models/DonorResponse");
const ActivityLog=require("../models/ActivityLog");
const logActivity=require("../utils/auditLog");

exports.dashboard=async(req,res)=>{
  const [users,donors,availableDonors,verifiedDonors,pendingVerification,requests,emergencyRequests,generalRequests,fulfilledRequests,pendingResponseRows,totalResponses,acceptedResponses,confirmedAppointments,completedDonations,bloodGroups,cities]=await Promise.all([
    User.countDocuments(),Donor.countDocuments(),Donor.countDocuments({available:true,verificationStatus:"verified"}),
    Donor.countDocuments({verificationStatus:"verified"}),Donor.countDocuments({verificationStatus:"pending"}),
    BloodRequest.countDocuments(),BloodRequest.countDocuments({requestType:"EMERGENCY"}),BloodRequest.countDocuments({requestType:"GENERAL"}),BloodRequest.countDocuments({status:"Fulfilled"}),
    BloodRequest.aggregate([
      {$match:{status:{$nin:["Cancelled","Expired","Fulfilled","Completed"]}}},
      {$unwind:"$matchedDonors"},
      {$lookup:{
        from:"donorresponses",
        let:{requestId:"$_id",donorId:"$matchedDonors"},
        pipeline:[{$match:{$expr:{$and:[{$eq:["$requestId","$$requestId"]},{$eq:["$donorId","$$donorId"]}]}}},{$limit:1}],
        as:"responses"
      }},
      {$match:{$expr:{$eq:[{$size:"$responses"},0]}}},
      {$count:"count"}
    ]).then(rows=>rows[0]?.count||0),DonorResponse.countDocuments(),DonorResponse.countDocuments({responseStatus:"accepted"}),
    Appointment.countDocuments({status:"Confirmed"}),Donation.countDocuments({verificationStatus:"verified",donationStatus:"completed"}),
    Donor.aggregate([{$group:{_id:"$bloodGroup",count:{$sum:1}}},{$sort:{_id:1}}]),
    Donor.aggregate([{$group:{_id:{city:"$city",state:"$state"},count:{$sum:1}}},{$sort:{count:-1}},{$limit:15}])
  ]);
  return res.json({stats:{users,donors,availableDonors,verifiedDonors,pendingVerification,requests,emergencyRequests,generalRequests,pendingResponses:pendingResponseRows,acceptedResponses,confirmedAppointments,completedDonations,fulfilledRequests,donations:await Donation.countDocuments()},bloodGroups,cities});
};
exports.users=async(req,res)=>res.json({users:await User.find().sort({createdAt:-1})});
exports.suspendUser=async(req,res)=>{
  const user=await User.findByIdAndUpdate(req.params.id,{suspended:req.body.suspended===true},{returnDocument:"after"}).select("-password");
  if(!user)return res.status(404).json({message:"User not found"});
  await logActivity(req.user._id,user.suspended?"user.suspended":"user.restored","User",user._id);
  return res.json({user});
};
exports.donors=async(req,res)=>{
  const filter={};
  if(req.query.bloodGroup)filter.bloodGroup=req.query.bloodGroup;
  if(req.query.city)filter.city=new RegExp(String(req.query.city).replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),"i");
  if(req.query.verificationStatus)filter.verificationStatus=req.query.verificationStatus;
  const page=Math.max(1,Number(req.query.page)||1);
  const donors=await Donor.find(filter).sort({createdAt:-1}).skip((page-1)*50).limit(50);
  return res.json({donors,total:await Donor.countDocuments(filter),page});
};
exports.updateDonor=async(req,res)=>{
  const allowed=["fullName","age","gender","phone","email","state","district","city","address","lastDonationDate","available","profileImage","consentToContact"];
  const update={};
  for(const field of allowed)if(req.body[field]!==undefined)update[field]=req.body[field];
  if(update.fullName)update.name=update.fullName;
  try{
    const donor=await Donor.findByIdAndUpdate(req.params.id,update,{returnDocument:"after",runValidators:true});
    if(!donor)return res.status(404).json({message:"Donor not found"});
    return res.json({donor});
  }catch(error){return res.status(400).json({message:error.message});}
};
exports.verifyDonor=async(req,res)=>{
  const verificationStatus=req.body.verificationStatus || (req.body.verified===false?"rejected":"verified");
  if(!["verified","rejected","pending"].includes(verificationStatus))return res.status(400).json({message:"Invalid verification status"});
  const donor=await Donor.findByIdAndUpdate(req.params.id,{verificationStatus,verified:verificationStatus==="verified"},{returnDocument:"after",runValidators:true});
  if(!donor)return res.status(404).json({message:"Donor not found"});
  if(donor.user){
    const Notification=require("../models/Notification");
    const notification=await Notification.create({recipient:donor.user,userId:donor.user,title:"Donor profile update",message:`Your donor profile is ${verificationStatus}.`,type:"system",notificationType:"verification"});
    req.app.get("io")?.to(donor.user.toString()).emit("notification",notification);
  }
  await logActivity(req.user._id,`donor.${verificationStatus}`,"Donor",donor._id);
  return res.json({donor});
};
exports.requests=async(req,res)=>res.json({requests:await BloodRequest.find().populate("requester","name email").sort({createdAt:-1})});
exports.reports=async(req,res)=>{
  const [bloodGroups,cities,statuses,activity]=await Promise.all([
    Donor.aggregate([{$group:{_id:"$bloodGroup",count:{$sum:1}}},{$sort:{_id:1}}]),
    Donor.aggregate([{$group:{_id:"$city",count:{$sum:1}}},{$sort:{count:-1}},{$limit:30}]),
    BloodRequest.aggregate([{$group:{_id:"$status",count:{$sum:1}}},{$sort:{_id:1}}]),
    ActivityLog.aggregate([{$group:{_id:"$action",count:{$sum:1}}},{$sort:{count:-1}},{$limit:30}])
  ]);
  return res.json({bloodGroups,cities,requestStatuses:statuses,activity});
};
exports.updateRequest=async(req,res)=>{
  const allowed=["Pending","Donor Contacted","Accepted","Cancelled","Expired"];
  if(!allowed.includes(req.body.status))return res.status(400).json({message:"Invalid request status"});
  const request=await BloodRequest.findByIdAndUpdate(req.params.id,{status:req.body.status},{returnDocument:"after",runValidators:true});
  if(!request)return res.status(404).json({message:"Request not found"});
  await logActivity(req.user._id,"request.status_updated","BloodRequest",request._id,{status:req.body.status});
  return res.json({request});
};
exports.donations=async(req,res)=>res.json({donations:await Donation.find().populate("donorId","fullName donorId bloodGroup").populate("requestId","requestId").sort({createdAt:-1})});
exports.appointments=async(req,res)=>res.json({appointments:await Appointment.find().populate("requestId","requestId bloodGroup requestType city").populate("donorId","fullName donorId bloodGroup").populate("userId","name fullName").sort({proposedDate:-1})});
exports.updateAppointment=async(req,res)=>{
  const status=req.body.status;
  if(!["Cancelled","Missed","Completed"].includes(status))return res.status(400).json({message:"Admin may cancel, mark missed, or complete an appointment"});
  const appointment=await Appointment.findById(req.params.id);
  if(!appointment)return res.status(404).json({message:"Appointment not found"});
  if(status==="Completed"){
    const verifiedDonation=await Donation.exists({requestId:appointment.requestId,donorId:appointment.donorId,verificationStatus:"verified",donationStatus:"completed"});
    if(!verifiedDonation)return res.status(409).json({message:"A verified donation is required before completing this appointment"});
  }
  appointment.status=status;
  if(status!=="Confirmed")appointment.confirmedDate=undefined;
  await appointment.save();
  await logActivity(req.user._id,"appointment.admin_updated","Appointment",appointment._id,{status});
  return res.json({appointment});
};
