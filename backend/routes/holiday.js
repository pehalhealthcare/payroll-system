const router = require("express").Router();
const auth = require("../middleware/auth");
const role = require("../middleware/role");
const ctrl = require("../controllers/holidayController");

router.post("/", auth, role("admin"), ctrl.createHoliday);
router.get("/", auth, ctrl.getHolidays);
router.delete("/:id", auth, role("admin"), ctrl.deleteHoliday);

module.exports = router;