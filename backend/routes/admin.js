const router = require("express").Router();
const auth = require("../middleware/auth");
const role = require("../middleware/role"); 
const ctrl = require("../controllers/adminController");

router.get("/dashboard", auth, role("admin"), ctrl.dashboard);

router.get("/employees", auth, role("admin"), ctrl.getEmployees);

router.get("/attendance", auth, role("admin"), ctrl.getAllAttendance);
router.get("/attendance/download", auth, role(["admin"]), ctrl.downloadAttendance);
router.get("/leaves", auth, role("admin"), ctrl.getLeaves);

router.put("/leave/:id", auth, role("admin"), ctrl.updateLeave);
router.get("/payroll", auth, role("admin"), ctrl.getPayrolls);

router.put("/payroll/pay/:id", auth, role("admin"), ctrl.markPaid);
router.get("/reports/attendance", auth, role("admin"), ctrl.attendanceReport);
router.get("/reports/salary", auth, role("admin"), ctrl.salaryReport);
router.get("/reports/salary/download", auth, role("admin"), ctrl.salaryReportCSV);
router.post("/payroll/generate-all", auth, role("admin"), ctrl.generateAllPayroll);
router.put("/payroll/approve", auth, role("admin"), ctrl.approvePayroll);
router.get("/attendance/corrections", auth, role("admin"), ctrl.getCorrectionRequests);
router.put("/attendance/edit/:id", auth, role("admin"), ctrl.adminEditAttendance);
router.put("/attendance/approve/:id", auth, role("admin"), ctrl.approveCorrection);
router.put("/salary/:id", auth, role("admin"), ctrl.updateSalaryStructure);
router.put("/attendance/reject/:id", auth, role("admin"), ctrl.rejectCorrection);
router.post("/attendance/bulk-approve", auth,  role("admin"), ctrl.bulkApprove);
router.get("/employee/:id", auth, role("admin"), ctrl.getEmployeeById);
module.exports = router;