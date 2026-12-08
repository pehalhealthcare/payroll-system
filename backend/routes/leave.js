const router = require("express").Router();
const auth = require("../middleware/auth");
const role = require("../middleware/role");
const ctrl = require("../controllers/leaveController");

router.post("/apply", auth, ctrl.applyLeave);

router.put("/manager-approve/:id", auth, role(["manager"]), ctrl.managerApprove);
router.put("/manager-reject/:id", auth, role(["manager"]), ctrl.managerReject);

router.put("/hr-approve/:id", auth, role(["hr"]), ctrl.hrApprove);
router.put("/hr-reject/:id", auth, role(["hr"]), ctrl.hrReject);

// ✅ Get all
router.get("/", auth, ctrl.getAllLeaves);

module.exports = router;