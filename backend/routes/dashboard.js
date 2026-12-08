const router = require("express").Router();
const auth = require("../middleware/auth");

const {
  employeeDashboard,
  adminDashboard
} = require("../controllers/dashboardController");

router.get("/employee", auth, employeeDashboard);
router.get("/admin", auth, adminDashboard);

module.exports = router;