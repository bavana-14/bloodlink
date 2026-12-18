const router = require("express").Router();
const { protect } = require("../middleware/auth");
const controller = require("../controllers/appointmentController");

router.use(protect);
router.post("/", controller.create);
router.get("/", controller.list);
router.get("/:id", controller.getOne);
router.patch("/:id/propose-date", controller.proposeDate);
router.patch("/:id/reschedule", controller.proposeDate);
router.patch("/:id/confirm", controller.confirm);
router.patch("/:id/cancel", controller.cancel);
module.exports = router;
