const User = require("../models/User");
const Employee = require("../models/Employee");
const Attendance = require("../models/Attendance");
const Leave = require("../models/Leave");
const Payroll = require("../models/Payroll");
const Holiday = require("../models/Holiday");
const calculateSalary = require("./payrollEngine");

// ================= DASHBOARD =================
exports.dashboard = async (req, res) => {
  try {

    // ✅ total employees
    const total = await Employee.countDocuments({
      userId: { $ne: null }
    });

    // ✅ today date
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // ✅ present
    const present = await Attendance.countDocuments({
      date: { $gte: today },
      status: { $in: ["Present", "Late"] }
    });

    // ✅ leaves
    const pendingLeaves = await Leave.countDocuments({
      status: { $in: ["Pending", "Manager_Approved"] }
    });

    const onLeave = await Leave.countDocuments({
      status: "Approved"
    });

    res.json({
      total,
      present,
      pendingLeaves,
      onLeave
    });

  } catch (err) {
    res.status(500).json({ msg: "Dashboard error" });
  }
};

// ================= EMPLOYEES =================
exports.getEmployees = async (req, res) => {
  try {
    const data = await Employee.find()
      .populate("userId", "name email role") // 👈 user data
      .populate("managerId", "name email");  // 👈 manager data

    res.json(data);
  } catch (err) {
    res.status(500).json({ msg: "Error fetching employees" });
  }
};

// ================= ATTENDANCE =================
exports.getAllAttendance = async (req, res) => {
  try {
    const { date } = req.query;

    let filter = {};

    if (date) {
      const start = new Date(date);
      start.setHours(0, 0, 0, 0);

      const end = new Date(date);
      end.setHours(23, 59, 59, 999);

      filter.date = { $gte: start, $lte: end };
    }

    const data = await Attendance.find(filter)
      .populate("employeeId", "name email")
      .sort({ date: -1 });

    res.json(data);

  } catch {
    res.status(500).json({ msg: "Error fetching attendance" });
  }
};

// ================= LEAVES =================
exports.getLeaves = async (req, res) => {
  const data = await Leave.find()
    .populate("employeeId", "name");

  res.json(data);
};

exports.updateLeave = async (req, res) => {
  try {
    const leave = await Leave.findById(req.params.id);

    if (!leave) {
      return res.status(404).json({ msg: "Leave not found" });
    }

    const userRole = req.user.role;

    // ❌ Already final processed
    if (["Approved", "Rejected"].includes(leave.status)) {
      return res.status(400).json({ msg: "Already processed" });
    }

    // 🔥 GET EMPLOYEE
    const emp = await Employee.findOne({ userId: leave.employeeId });

    if (!emp) {
      return res.status(404).json({ msg: "Employee not found" });
    }

    // 🔥 CALCULATE LEAVE DAYS
    const days =
      Math.ceil(
        (new Date(leave.toDate) - new Date(leave.fromDate)) /
        (1000 * 60 * 60 * 24)
      ) + 1;

    let unpaidDays = 0;

    // ================= ADMIN =================
    if (userRole === "admin") {

      if (req.body.status === "Approved") {

        // 🔥 BALANCE CHECK + DEDUCTION
        if (emp.leaveBalance[leave.type] >= days) {
          emp.leaveBalance[leave.type] -= days;
        } else {
          unpaidDays = days - emp.leaveBalance[leave.type];
          emp.leaveBalance[leave.type] = 0;
        }

        await emp.save();

        leave.status = "Approved";
        leave.approvedBy = req.user.id;
        leave.approvedAt = new Date();
        leave.unpaidDays = unpaidDays;
      }

      if (req.body.status === "Rejected") {
        leave.status = "Rejected";
      }
    }

    // ================= MANAGER =================
    else if (userRole === "manager") {

      if (String(emp.managerId) !== String(req.user.id)) {
        return res.status(403).json({ msg: "Not your team member" });
      }

      if (leave.status !== "Pending_Manager") {
        return res.status(400).json({ msg: "Already processed" });
      }

      if (req.body.status === "Manager_Approved") {
        leave.status = "Manager_Approved";
      }

      if (req.body.status === "Rejected") {
        leave.status = "Rejected";
      }
    }

    // ================= HR =================
    else if (userRole === "hr") {

      if (leave.status !== "Manager_Approved") {
        return res.status(400).json({ msg: "Manager approval pending" });
      }

      if (req.body.status === "HR_Approved") {

        // 🔥 BALANCE CHECK + DEDUCTION
        if (emp.leaveBalance[leave.type] >= days) {
          emp.leaveBalance[leave.type] -= days;
        } else {
          unpaidDays = days - emp.leaveBalance[leave.type];
          emp.leaveBalance[leave.type] = 0;
        }

        await emp.save();

        leave.status = "Approved";
        leave.approvedBy = req.user.id;
        leave.approvedAt = new Date();
        leave.unpaidDays = unpaidDays;
      }

      if (req.body.status === "Rejected") {
        leave.status = "Rejected";
      }
    }

    await leave.save();

    res.json({
      msg: "Leave updated successfully",
      leave
    });

  } catch (err) {
    console.log(err);
    res.status(500).json({ msg: "Error updating leave" });
  }
};

// ================= PAYROLL =================
exports.generateAllPayroll = async (req, res) => {
  try {
    const month = req.body.month || new Date().getMonth() + 1;
    const year = req.body.year || new Date().getFullYear();
    const employees = await Employee.find({ userId: { $ne: null } });

    for (let emp of employees) {

      const exists = await Payroll.findOne({
        employeeId: emp.userId,
        month,
        year
      });

      if (exists) continue;

      const data = await calculateSalary(
        emp.userId,
        month,
        year
      );

      await Payroll.create({
        employeeId: emp.userId,
        month,
        year,
        ...data,
        status: "Draft"
      });
    }

    res.json({ msg: "Payroll generated successfully" });

  } catch (err) {
    console.log(err);
    res.status(500).json({ msg: "Error generating payroll" });
  }
};

// ================= GET PAYROLL =================
exports.getPayrolls = async (req, res) => {
  try {
    const { month, year } = req.query;

    let filter = {};

    // ✅ CORRECT FILTER
    if (month && year) {
      filter.month = Number(month);
      filter.year = Number(year);
    }

    const data = await Payroll.find(filter)
      .populate("employeeId", "name");

    res.json(data);

  } catch (err) {
    console.log(err);
    res.status(500).json({ msg: "Error fetching payroll" });
  }
};

// ================= MARK PAID =================
exports.markPaid = async (req, res) => {
  try {
    const payroll = await Payroll.findByIdAndUpdate(
      req.params.id,
      {
        status: "Paid",
        paidAt: new Date()
      },
      { returnDocument: "after" }
    );

    res.json(payroll);
  } catch {
    res.status(500).json({ msg: "Payment failed" });
  }
};


// Monthly Attendance Report
exports.attendanceReport = async (req, res) => {
  const { month } = req.query;

  const start = new Date(`${month}-01`);
  const end = new Date(start);
  end.setMonth(end.getMonth() + 1);

  const data = await Attendance.find({
    date: { $gte: start, $lt: end }
  }).populate("employeeId", "name");

  res.json(data);
};


// Salary Report
exports.salaryReport = async (req, res) => {
  try {
    const data = await Payroll.find().populate("employeeId", "name email");

    res.json(data); // ✅ JSON return
  } catch {
    res.status(500).json({ msg: "Error fetching report" });
  }
};

exports.salaryReportCSV = async (req, res) => {
  const data = await Payroll.find().populate("employeeId", "name");

  let csv = "Name,Salary,Status\n";

  data.forEach(d => {
    csv += `${d.employeeId?.name},${d.netSalary},${d.status}\n`;
  });

  res.header("Content-Type", "text/csv");
  res.attachment("salary-report.csv");
  res.send(csv);
};

exports.submitPayroll = async (req, res) => {
  try {
    await Payroll.updateMany(
      { status: "Draft" },
      { status: "HR_Submitted" }
    );

    res.json({ msg: "Payroll submitted by HR" });
  } catch {
    res.status(500).json({ msg: "Submit failed" });
  }
};

exports.approvePayroll = async (req, res) => {
  try {
    await Payroll.updateMany(
      { status: "HR_Submitted" },
      { status: "Admin_Approved" }
    );

    res.json({ msg: "Payroll approved by Admin" });
  } catch {
    res.status(500).json({ msg: "Approval failed" });
  }
};

exports.getCorrectionRequests = async (req, res) => {
  const data = await Attendance.find({
    correctionRequested: true,
    correctionStatus: "Pending"
  }).populate("employeeId", "name");

  res.json(data);
};

exports.approveCorrection = async (req, res) => {
  try {
    const attendance = await Attendance.findById(req.params.id);

    if (attendance.correctionStatus !== "Pending") {
      return res.status(400).json({ message: "Already processed" });
    }

    const { checkIn, checkOut } = attendance.correctionData;

    // 🔥 अब ये already Date है
    attendance.checkIn = new Date(checkIn);
    attendance.checkOut = new Date(checkOut);

    // 🔥 working hours
    const diff =
      (attendance.checkOut - attendance.checkIn) /
      (1000 * 60 * 60);

    attendance.workingHours = diff.toFixed(2);

    attendance.correctionStatus = "Approved";
    attendance.correctionRequested = false;

    await attendance.save();

    res.json({ message: "Approved & Updated" });

  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Error approving" });
  }
};

exports.rejectCorrection = async (req, res) => {
  const attendance = await Attendance.findById(req.params.id);

  if (attendance.correctionStatus !== "Pending") {
    return res.status(400).json({ message: "Already processed" });
  }

  attendance.correctionStatus = "Rejected";
  await attendance.save();

  res.json({ message: "Rejected" });
};

exports.bulkApprove = async (req, res) => {
  const { ids } = req.body;

  const records = await Attendance.find({ _id: { $in: ids } });

  for (let att of records) {
    if (att.correctionStatus === "Pending") {
      att.checkIn = att.correctionData.checkIn;
      att.checkOut = att.correctionData.checkOut;
      att.correctionStatus = "Approved";
      await att.save();
    }
  }

  res.json({ message: "Bulk Approved" });
};
exports.adminEditAttendance = async (req, res) => {
  try {
    const { checkIn, checkOut } = req.body;

    if (!checkIn || !checkOut) {
      return res.status(400).json({ msg: "Time required" });
    }

    const attendance = await Attendance.findById(req.params.id);

    if (!attendance) {
      return res.status(404).json({ msg: "Not found" });
    }

    const baseDate = new Date(attendance.date);

    const [inH, inM] = checkIn.split(":");
    const [outH, outM] = checkOut.split(":");

    const newCheckIn = new Date(baseDate);
    newCheckIn.setHours(Number(inH), Number(inM));

    const newCheckOut = new Date(baseDate);
    newCheckOut.setHours(Number(outH), Number(outM));

    // 🔥 validation
    if (newCheckOut <= newCheckIn) {
      return res.status(400).json({ msg: "Invalid time range" });
    }

    attendance.checkIn = newCheckIn;
    attendance.checkOut = newCheckOut;

    const diff =
      (newCheckOut - newCheckIn) / (1000 * 60 * 60);

    attendance.workingHours = diff.toFixed(2);

    await attendance.save();

    res.json({ message: "Updated successfully" });

  } catch (err) {
    console.log(err);
    res.status(500).json({ msg: "Update failed" });
  }
};

exports.autoMarkHolidayAttendance = async () => {
  try {
    const holidays = await Holiday.find();

    for (let h of holidays) {

      const start = new Date(h.date);
      start.setHours(0, 0, 0, 0);

      const end = new Date(h.date);
      end.setHours(23, 59, 59, 999);

      const users = await User.find({ role: "employee" });

      for (let u of users) {

        const exists = await Attendance.findOne({
          employeeId: u._id,
          date: { $gte: start, $lte: end }
        });

        if (!exists) {
          await Attendance.create({
            employeeId: u._id,
            date: start,
            status: "Holiday",
            workingHours: 0
          });
        }
      }
    }

  } catch (err) {
    console.log(err);
  }
};

exports.updateSalaryStructure = async (req, res) => {
  try {
    const { basic, hra, allowance, deduction } = req.body;

    const emp = await Employee.findById(req.params.id);

    if (!emp) {
      return res.status(404).json({ msg: "Employee not found" });
    }

    emp.basic = basic;
    emp.hra = hra;
    emp.allowance = allowance;
    emp.deduction = deduction;

    await emp.save();

    res.json({ msg: "Salary updated", emp });

  } catch (err) {
    res.status(500).json({ msg: "Error updating salary" });
  }
};

exports.getEmployeeById = async (req, res) => {
  try {
    const emp = await Employee.findById(req.params.id);

    if (!emp) {
      return res.status(404).json({ msg: "Employee not found" });
    }

    res.json(emp);
  } catch {
    res.status(500).json({ msg: "Error fetching employee" });
  }
};

exports.downloadAttendance = async (req, res) => {
  try {
    const { date } = req.query;

    let filter = {};

    if (date) {
      const start = new Date(date);
      const end = new Date(date);
      end.setHours(23, 59, 59, 999);

      filter.date = { $gte: start, $lte: end };
    }

    const data = await Attendance.find(filter)
      .populate("employeeId", "name email");

    // 🔥 CSV HEADER
    let csv = "Employee,Email,Date,CheckIn,CheckOut,Status\n";

    data.forEach(d => {
      csv += `${d.employeeId?.name || ""},`;
      csv += `${d.employeeId?.email || ""},`;
      csv += `${new Date(d.date).toLocaleDateString()},`;
      csv += `${d.checkIn ? new Date(d.checkIn).toLocaleTimeString() : ""},`;
      csv += `${d.checkOut ? new Date(d.checkOut).toLocaleTimeString() : ""},`;
      csv += `${d.status}\n`;
    });

    res.setHeader("Content-Type", "text/csv");
    res.setHeader(
      "Content-Disposition",
      "attachment; filename=attendance-report.csv"
    );

    res.send(csv);

  } catch (err) {
    console.log(err);
    res.status(500).json({ msg: "Download error" });
  }
};