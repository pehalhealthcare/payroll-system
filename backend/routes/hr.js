const router = require("express").Router();
const auth = require("../middleware/auth");
const role = require("../middleware/role");
const ctrl = require("../controllers/adminController");


router.get("/attendance", auth, role("hr"), ctrl.getAllAttendance);

router.get("/leaves", auth, role("hr"), ctrl.getLeaves);

router.get("/payroll", auth, role("hr"), ctrl.getPayrolls);

router.put("/leave/:id", auth, role("hr"), ctrl.updateLeave);

router.post("/payroll/generate-all", auth, role("hr"), ctrl.generateAllPayroll);

router.put("/payroll/submit", auth, role("hr"), ctrl.submitPayroll);
router.put("/payroll/submit", auth, role("hr"), ctrl.submitPayroll);
router.get("/dashboard", auth, role("hr"), ctrl.dashboard);

module.exports = router;