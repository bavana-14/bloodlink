const router=require("express").Router();
const ContactMessage=require("../models/ContactMessage");
router.post("/",async(req,res)=>{
  try{
    const {name,email,subject,message}=req.body;
    if(!name||!email||!subject||!message)return res.status(400).json({message:"All contact fields are required"});
    const record=await ContactMessage.create({name,email,subject,message});
    return res.status(201).json({message:"Your message was sent successfully.",id:record._id});
  }catch(error){return res.status(400).json({message:error.message});}
});
module.exports=router;
