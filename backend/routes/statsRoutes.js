const router=require("express").Router();
const {publicStats}=require("../controllers/statsController");
router.get("/",publicStats);
module.exports=router;
