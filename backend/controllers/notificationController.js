const Notification=require("../models/Notification");
const ownerFilter=user=>({$or:[{recipient:user._id},{userId:user._id}]});
exports.getNotifications=async(req,res)=>{
  const notifications=await Notification.find(ownerFilter(req.user)).sort({createdAt:-1}).limit(100);
  return res.json({notifications});
};
exports.unreadCount=async(req,res)=>{
  const count=await Notification.countDocuments({$and:[ownerFilter(req.user),{$or:[{read:false},{isRead:false}]}]});
  return res.json({count});
};
exports.markRead=async(req,res)=>{
  const notification=await Notification.findOneAndUpdate(
    {_id:req.params.id,...ownerFilter(req.user)},
    {$set:{read:true,isRead:true}},
    {returnDocument:"after"}
  );
  if(!notification) return res.status(404).json({message:"Notification not found"});
  return res.json({notification});
};
exports.markAllRead=async(req,res)=>{
  const result=await Notification.updateMany(ownerFilter(req.user),{$set:{read:true,isRead:true}});
  return res.json({modifiedCount:result.modifiedCount});
};
exports.remove=async(req,res)=>{
  const notification=await Notification.findOneAndDelete({_id:req.params.id,...ownerFilter(req.user)});
  if(!notification)return res.status(404).json({message:"Notification not found"});
  return res.json({message:"Notification deleted"});
};
