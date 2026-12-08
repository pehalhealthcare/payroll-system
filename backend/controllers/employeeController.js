const Employee = require("../models/Employee");
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const generateEmployeeId = require("../utils/generateEmployeeId");
const Attendance = require("../models/Attendance");
const allowedRoles = ["hr", "manager", "employee"];

// CREATE USER + EMPLOYEE
exports.createEmployee = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      role,
      department,
      designation,
      basic,
      hra,
      allowance,
      deduction,
      managerId,
      joiningDate,
      employmentType,
      costCenter,
      assignedWarehouse,
      hourlyRate,
      dailyLabourRate
    } = req.body;

    // 1. Create User
    const hash = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      password:hash,
      role
    });

    // 2. Create Employee record for staff roles when salary/department info is provided
    const staffRoles = [
      "employee",
      "hr",
      "manager",
      "purchase_manager",
      "sales_manager",
      "store_manager",
      "production_manager",
      "accountant"
    ];
    if (staffRoles.includes(role)) {
      const employeeId = await generateEmployeeId();

      await Employee.create({
        userId: user._id,
        employeeId,
        name,
        department,
        designation,
        basic,
        hra,
        allowance,
        deduction,
        managerId: role === "employee" ? managerId : null,
        joiningDate,
        employmentType,
        costCenter: costCenter || "general",
        assignedWarehouse: assignedWarehouse || null,
        hourlyRate: Number(hourlyRate) || 0,
        dailyLabourRate: Number(dailyLabourRate) || 0
      });
    }

    res.json({ msg: "User Created Successfully" });

  } catch (err) {
    console.log(err);
    res.status(500).json({ msg: "Error creating user" });
  }
};

exports.getEmployees = async (req, res) => {
  try {

    // 🔥 CASE 1: Dropdown ke liye (manager / hr list)
    if (req.query.role) {
      const users = await User.find({ role: req.query.role })
        .select("_id name email role");

      return res.json(users);
    }

    // 🔥 CASE 2: HR login → only employees
    if (req.user.role === "hr") {

      const list = await Employee.find()
        .populate({
          path: "userId",
          match: { role: "employee" }, // 🔥 FILTER
          select: "name email role"
        })
        .populate("managerId", "name email");

      // 🔥 null remove (very important)
      const filtered = list.filter(e => e.userId !== null);

      return res.json(filtered);
    }

    // 🔥 CASE 3: Admin → all
    const list = await Employee.find()
      .populate("userId", "name email role")
      .populate("managerId", "name email");

    res.json(list);

  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Server Error" });
  }
};
// UPDATE
exports.updateEmployee = async (req, res) => {
  const emp = await Employee.findByIdAndUpdate(
    req.params.id,
    req.body,
    { new: true }
  );
  res.json(emp);
};

// DELETE
exports.deleteEmployee = async (req, res) => {
  await Employee.findByIdAndDelete(req.params.id);
  res.json({ msg: "Deleted" });
};

exports.requestCorrection = async (req, res) => {
  const attendance = await Attendance.findById(req.params.id);

  attendance.correctionRequested = true;
  attendance.correctionStatus = "Pending";
  attendance.correctionRequestedAt = new Date();

  attendance.correctionData = {
    checkIn: req.body.checkIn,
    checkOut: req.body.checkOut,
    reason: req.body.reason || ""
  };

  await attendance.save();

  res.json({ message: "Request sent" });
};