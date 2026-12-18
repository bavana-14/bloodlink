const router = require("express").Router();
const { protect } = require("../middleware/auth");
const controller = require("../controllers/searchHistoryController");

router.use(protect);
router.post("/", controller.create);
router.get("/", controller.list);
router.delete("/", controller.clear);
router.get("/:id", controller.getOne);
router.delete("/:id", controller.removeOne);
module.exports = router;
