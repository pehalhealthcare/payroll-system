const mongoose = require("mongoose");

const schema = new mongoose.Schema({
employeeId: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "User"   // ✅ IMPORTANT
},
  month: Number,
  year: Number,

  basic: Number,
  hra: Number,
  allowance: Number,

  pf: Number,
  esi: Number,
  pt: Number,

  lop: Number,
  presentDays: Number,

  netSalary: Number,

  status: {
    type: String,
    enum: ["Draft", "HR_Submitted", "Admin_Approved", "Paid"],
    default: "Draft"
  },

  paidAt: Date
});

module.exports = mongoose.model("Payroll", schema);