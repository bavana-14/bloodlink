const router = require("express").Router();
const { protect, authorize } = require("../middleware/auth");
const { getMatches } = require("../controllers/requestController");
router.use(protect, authorize("donor", "admin"));
router.get("/requests", getMatches);
router.get("/request-history", getMatches);
module.exports = router;
