const Attendance = require("../models/Attendance");
const Leave = require("../models/Leave");
const Payroll = require("../models/Payroll");
const User = require("../models/User");

// ✅ Employee Dashboard
exports.employeeDashboard = async (req, res) => {
  try {
    const userId = req.user.id;

    const start = new Date();
    start.setDate(1);
    start.setHours(0, 0, 0, 0);

    const end = new Date();

    const present = await Attendance.countDocuments({
      employeeId: userId,
      status: { $in: ["Present", "Late"] },
      date: { $gte: start, $lte: end },
    });

    const leaves = await Leave.countDocuments({
      employeeId: userId,
      status: "Approved",
      fromDate: { $gte: start },
    });

    const payroll = await Payroll.findOne({ employeeId: userId })
      .sort({ createdAt: -1 });

    res.json({
      present,
      leaves,
      salary: payroll?.netSalary || 0,
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Employee dashboard error" });
  }
};


// ✅ Admin Dashboard
exports.adminDashboard = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // 👇 total employees
    const total = await User.countDocuments({ role: "employee" });

    // 👇 present today
    const present = await Attendance.countDocuments({
      date: { $gte: today },
      status: { $in: ["Present", "Late"] },
    });

    // 👇 leaves today
    const leaves = await Leave.countDocuments({
      status: "Approved",
      fromDate: { $lte: today },
      toDate: { $gte: today },
    });

    // 👇 total salary paid (optional)
    const payrolls = await Payroll.find();
    const totalSalary = payrolls.reduce(
      (sum, p) => sum + (p.netSalary || 0),
      0
    );

    res.json({
      total,
      present,
      leaves,
      totalSalary,
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Admin dashboard error" });
  }
};