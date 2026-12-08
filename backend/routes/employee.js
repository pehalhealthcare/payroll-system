const router = require("express").Router();
const auth = require("../middleware/auth");
const role = require("../middleware/role");
const ctrl = require("../controllers/employeeController");

router.post("/", auth, role(["admin"]), ctrl.createEmployee);
router.get("/", auth, ctrl.getEmployees);
router.put("/:id", auth, role(["admin"]), ctrl.updateEmployee);
router.delete("/:id", auth, role(["admin"]), ctrl.deleteEmployee);
router.put("/attendance/correction/:id", auth, role("employee"), ctrl.requestCorrection);
module.exports = router;