const mongoose = require("mongoose");
const Employee = require("../models/Employee");
const Attendance = require("../models/Attendance");
const Leave = require("../models/Leave");
const Payroll = require("../models/Payroll");
const Holiday = require("../models/Holiday");
const PDFDocument = require("pdfkit");
const calculateSalary = require("./payrollEngine");

exports.generatePayroll = async (req, res) => {
  try {
    const month = new Date().getMonth() + 1;
    const year = new Date().getFullYear();

    const data = await calculateSalary(
      req.params.id,
      month,
      year
    );

    const payroll = await Payroll.create({
      employeeId: req.params.id,
      month,
      year,
      ...data,
      status: "Draft"
    });

    res.json(payroll);

  } catch (err) {
    res.status(500).json({ msg: "Error" });
  }
};
exports.approvePayroll = async (req, res) => {
  const payroll = await Payroll.findById(req.params.id);

  payroll.status = "Approved";
  await payroll.save();

  res.json(payroll);
};
exports.downloadPayslip = async (req, res) => {
  try {
    const userId = req.user.id; // ✅ FIX

    const payroll = await Payroll.findOne({
      employeeId: userId,
      status: { $in: ["Paid", "Admin_Approved"] }
    }).sort({ year: -1, month: -1 });

    if (!payroll) {
      return res.status(404).json({ msg: "No payroll found" });
    }

    const emp = await Employee.findOne({ userId });

    const doc = new PDFDocument();

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      "attachment; filename=payslip.pdf"
    );

    doc.pipe(res);

    // ✅ HEADER
    doc.fontSize(20).text("Salary Payslip", { align: "center" });
    doc.moveDown();

    // ✅ EMPLOYEE INFO (FIXED)
    doc.fontSize(12).text(`Employee Name: ${emp?.name || "N/A"}`);
    doc.text(`Employee ID: ${userId}`);
    doc.text(`Month: ${payroll.month}/${payroll.year}`);
    doc.moveDown();

    // ✅ EARNINGS
    doc.text("Earnings", { underline: true });
    doc.text(`Basic: ₹${payroll.basic || 0}`);
    doc.text(`HRA: ₹${payroll.hra || 0}`);
    doc.text(`Allowance: ₹${payroll.allowance || 0}`);
    doc.text(`Overtime: ₹${payroll.overtimePay || 0}`);

    doc.moveDown();

    // ✅ DEDUCTIONS
    doc.text("Deductions", { underline: true });
    doc.text(`PF: ₹${payroll.pf || 0}`);
    doc.text(`ESI: ₹${payroll.esi || 0}`);
    doc.text(`PT: ₹${payroll.pt || 0}`);

    doc.moveDown();

    // ✅ NET
    doc.fontSize(14).text(`Net Salary: ₹${payroll.netSalary}`, {
      bold: true,
    });

    doc.end();

  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Error generating PDF" });
  }
};
// ✅ GET PAYSLIP
exports.getMyPayslip = async (req, res) => {
  try {
    console.log("USER:", req.user);

    const userId = req.user?.id;

    if (!userId) {
      return res.status(400).json({ msg: "User ID missing" });
    }

    const payroll = await Payroll.findOne({
      employeeId: userId, // ✅ FIXED
      status: { $in: ["Paid", "Admin_Approved"] }
    }).sort({ year: -1, month: -1 });

    console.log("PAYROLL:", payroll);

    if (!payroll) {
      return res.status(404).json({ msg: "No payslip found" });
    }

    res.json(payroll);

  } catch (err) {
    console.log("ERROR:", err);
    res.status(500).json({ msg: "Error" });
  }
};