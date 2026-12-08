const Employee = require("../models/Employee");
const Attendance = require("../models/Attendance");
const Leave = require("../models/Leave");

// helper
const getTodayRange = () => {
  const start = new Date();
  start.setHours(0, 0, 0, 0);

  const end = new Date();
  end.setHours(23, 59, 59, 999);

  return { start, end };
};


// ================= DASHBOARD =================
exports.getManagerDashboard = async (req, res) => {
  try {
    const managerId = req.user.id;

    // team employees
    const team = await Employee.find({ managerId });

    const empIds = team.map(e => e.userId);

    const { start, end } = getTodayRange();

    // attendance today
    const todayAttendance = await Attendance.find({
      employeeId: { $in: empIds },
      date: { $gte: start, $lte: end }
    });

    const total = team.length;
    const present = todayAttendance.length;
    const late = todayAttendance.filter(a => a.status === "Late").length;

    // pending requests
    const pending = await Leave.countDocuments({
      managerId,
      status: "Pending_Manager"
    });

    res.json({
      total,
      present,
      late,
      pending
    });

  } catch {
    res.status(500).json({ msg: "Dashboard error" });
  }
};



// ================= TEAM ATTENDANCE =================
exports.getTeamAttendance = async (req, res) => {
  try {
    const managerId = req.user.id;

    const team = await Employee.find({ managerId })
      .populate("userId", "name email");

    const empIds = team.map(e => e.userId._id);

    const { start, end } = getTodayRange();

    const data = await Attendance.find({
      employeeId: { $in: empIds },
      date: { $gte: start, $lte: end }
    }).populate("employeeId", "name email");

    res.json(data);

  } catch (err) {
    console.log(err);
    res.status(500).json({ msg: "Error" });
  }
};



// ================= APPROVALS =================
exports.getApprovals = async (req, res) => {
  try {
    const managerId = req.user.id;

    const leaves = await Leave.find({
      managerId
    })
    .populate("employeeId", "name")
    .sort({ createdAt: -1 });

    res.json(leaves);

  } catch {
    res.status(500).json({ msg: "Error" });
  }
};

// ================= UPDATE APPROVAL =================
exports.updateApproval = async (req, res) => {
  try {
    const { status } = req.body;

    const leave = await Leave.findById(req.params.id);

    if (!leave) {
      return res.status(404).json({ msg: "Leave not found" });
    }

    if (leave.managerId.toString() !== req.user.id) {
      return res.status(403).json({ msg: "Not allowed" });
    }

    if (leave.status !== "Pending_Manager") {
      return res.status(400).json({ msg: "Already processed" });
    }

    // 🔥 FINAL STATUS HANDLING
    if (status === "Manager_Approved") {
      leave.status = "Manager_Approved";
    }

    if (status === "Rejected") {
      leave.status = "Rejected";
    }

    await leave.save();

    res.json(leave);

  } catch {
    res.status(500).json({ msg: "Update failed" });
  }
};

exports.getTeamSummary = async (req, res) => {
  try {
    const managerId = req.user.id;

    const team = await Employee.find({ managerId })
      .populate("userId", "name email");

    // 🔥 SAFE FILTER (important)
    const validTeam = team.filter(emp => emp.userId);

    const empIds = validTeam.map(e => e.userId._id);

    const { start, end } = getTodayRange();

    const attendance = await Attendance.find({
      employeeId: { $in: empIds },
      date: { $gte: start, $lte: end }
    });

    // 🔥 map
    const map = {};
    attendance.forEach(a => {
      map[a.employeeId.toString()] = a;
    });

    const result = validTeam.map(emp => {
      const id = emp.userId._id.toString();
      const att = map[id];

      return {
        employeeId: id,
        name: emp.userId.name,     // ✅ now guaranteed
        email: emp.userId.email,   // ✅ now guaranteed
        status: att?.status || "Absent",
        checkIn: att?.checkIn || null,
        checkOut: att?.checkOut || null
      };
    });

    res.json(result);

  } catch (err) {
    console.log(err);
    res.status(500).json({ msg: "Error" });
  }
};


exports.getCorrectionRequests = async (req, res) => {
  try {
    const managerId = req.user.id;

    const team = await Employee.find({ managerId });
    const empIds = team.map(e => e.userId);

    const data = await Attendance.find({
      employeeId: { $in: empIds },
      correctionRequested: true,
      correctionStatus: "Pending"
    }).populate("employeeId", "name email");

    res.json(data);

  } catch {
    res.status(500).json({ msg: "Error" });
  }
};

exports.updateCorrection = async (req, res) => {
  try {
    const { status } = req.body;

    const att = await Attendance.findById(req.params.id);

    if (!att) return res.status(404).json({ msg: "Not found" });

    if (status === "Approved") {
      att.correctionStatus = "Manager_Approved";
    }

    if (status === "Rejected") {
      att.correctionStatus = "Rejected";
    }

    await att.save();

    res.json(att);

  } catch {
    res.status(500).json({ msg: "Error" });
  }
};