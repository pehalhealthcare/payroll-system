const router = require("express").Router();
const auth = require("../middleware/auth");
const ctrl = require("../controllers/attendanceController");
const role = require("../middleware/role");

router.post("/punch-in", auth, ctrl.punchIn);
router.post("/punch-out", auth, ctrl.punchOut);
router.get("/", auth, ctrl.getMyAttendance);
router.put("/correction-request/:id", auth, ctrl.requestCorrection);
module.exports = router;