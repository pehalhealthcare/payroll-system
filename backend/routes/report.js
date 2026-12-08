const router = require("express").Router();
const auth = require("../middleware/auth");

const Attendance = require("../models/Attendance");
const Payroll = require("../models/Payroll");

// Attendance report
router.get("/attendance", auth, async (req, res) => {
  const data = await Attendance.find();
  res.json(data);
});

// Salary register
router.get("/salary", auth, async (req, res) => {
  const data = await Payroll.find();
  res.json(data);
});

module.exports = router;