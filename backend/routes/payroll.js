const router = require("express").Router();
const auth = require("../middleware/auth");
const role = require("../middleware/role");
const ctrl = require("../controllers/payrollController");

// HR/Admin
router.post("/generate/:id", auth, role(["hr", "admin"]), ctrl.generatePayroll);
router.put("/approve/:id", auth, role(["hr"]), ctrl.approvePayroll);

// EMPLOYEE
router.get("/", auth, ctrl.getMyPayslip);
router.get("/payslip", auth, ctrl.downloadPayslip);

module.exports = router;