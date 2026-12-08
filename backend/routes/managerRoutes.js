const router = require("express").Router();
const auth = require("../middleware/auth");
const ctrl = require("../controllers/managerController");

router.get("/dashboard", auth, ctrl.getManagerDashboard);
router.get("/attendance", auth, ctrl.getTeamAttendance);
router.get("/approvals", auth, ctrl.getApprovals);
router.put("/approvals/:id", auth, ctrl.updateApproval);
router.get("/team-summary", auth, ctrl.getTeamSummary);
router.get("/corrections", auth, ctrl.getCorrectionRequests);
router.put("/corrections/:id", auth, ctrl.updateCorrection);
module.exports = router;