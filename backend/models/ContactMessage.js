const mongoose=require("mongoose");
const contactMessageSchema=new mongoose.Schema({
  name:{type:String,required:true,trim:true,maxlength:100},
  email:{type:String,required:true,lowercase:true,trim:true,match:/^\S+@\S+\.\S+$/},
  subject:{type:String,required:true,trim:true,maxlength:160},
  message:{type:String,required:true,trim:true,maxlength:5000},
  status:{type:String,enum:["new","reviewed","closed"],default:"new"}
},{timestamps:true,collection:"contactmessages"});
module.exports=mongoose.model("ContactMessage",contactMessageSchema);
