const Leave = require("../models/Leave");
const Employee = require("../models/Employee");


// ✅ APPLY LEAVE
exports.applyLeave = async (req, res) => {
  try {
    const emp = await Employee.findOne({ userId: req.user.id });

    if (!emp) return res.status(404).json({ msg: "Employee not found" });

    const leave = await Leave.create({
      ...req.body,
      employeeId: req.user.id,
      managerId: emp.managerId,
      status: "Pending_Manager"
    });

    res.json(leave);

  } catch {
    res.status(500).json({ msg: "Apply failed" });
  }
};


// ✅ MANAGER APPROVAL
exports.managerApprove = async (req, res) => {
  try {
    const leave = await Leave.findById(req.params.id);

    if (!leave) return res.status(404).json({ msg: "Not found" });

    if (leave.status !== "Pending_Manager") {
      return res.status(400).json({ msg: "Already processed" });
    }

    leave.status = "Manager_Approved";
    await leave.save();

    res.json(leave);

  } catch {
    res.status(500).json({ msg: "Manager approval failed" });
  }
};


// ❌ MANAGER REJECT
exports.managerReject = async (req, res) => {
  try {
    const leave = await Leave.findById(req.params.id);

    if (!leave) return res.status(404).json({ msg: "Not found" });

    if (leave.status !== "Pending_Manager") {
      return res.status(400).json({ msg: "Already processed" });
    }

    leave.status = "Rejected";
    await leave.save();

    res.json(leave);

  } catch {
    res.status(500).json({ msg: "Reject failed" });
  }
};


// ✅ HR FINAL APPROVAL
exports.hrApprove = async (req, res) => {
  try {
    const leave = await Leave.findById(req.params.id);

    if (!leave) return res.status(404).json({ msg: "Not found" });

    if (leave.status !== "Manager_Approved") {
      return res.status(400).json({ msg: "Manager approval pending" });
    }

    const emp = await Employee.findOne({ userId: leave.employeeId });

    if (!emp) return res.status(404).json({ msg: "Employee not found" });

    const days =
      (new Date(leave.toDate) - new Date(leave.fromDate)) /
        (1000 * 60 * 60 * 24) + 1;

    if (!emp.leaveBalance[leave.type] || emp.leaveBalance[leave.type] < days) {
      return res.status(400).json({ msg: "Insufficient balance" });
    }

    emp.leaveBalance[leave.type] -= days;

    leave.status = "Approved";

    await emp.save();
    await leave.save();

    res.json(leave);

  } catch {
    res.status(500).json({ msg: "HR approval failed" });
  }
};


// ❌ HR REJECT
exports.hrReject = async (req, res) => {
  try {
    const leave = await Leave.findById(req.params.id);

    if (!leave) return res.status(404).json({ msg: "Not found" });

    if (leave.status !== "Manager_Approved") {
      return res.status(400).json({ msg: "Invalid stage" });
    }

    leave.status = "Rejected";

    await leave.save();

    res.json(leave);

  } catch {
    res.status(500).json({ msg: "Reject failed" });
  }
};


// ✅ GET LEAVES
exports.getAllLeaves = async (req, res) => {
  try {
    let data;

    if (req.user.role === "hr") {
      data = await Leave.find().populate("employeeId");
    } 
    else if (req.user.role === "manager") {
      data = await Leave.find({ managerId: req.user.id }).populate("employeeId");
    } 
    else {
      data = await Leave.find({ employeeId: req.user.id });
    }

    res.json(data);

  } catch {
    res.status(500).json({ msg: "Error fetching leaves" });
  }
};