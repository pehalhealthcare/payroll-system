const mongoose = require("mongoose");

const schema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",   // 🔥 VERY IMPORTANT
  }, name: String,
  department: String,
  designation: String,
  basic: Number,
  hra: Number,
  allowance: Number,
  deduction: Number,
  leaveBalance: {
    CL: { type: Number, default: 10 },
    SL: { type: Number, default: 5 },
    PL: { type: Number, default: 15 }
  },
  joiningDate: Date,
  employmentType: {
    type: String,
    enum: ["full-time", "intern", "contract"],
    default: "full-time"
  },
  managerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  },
  salaryStructure: {
    basic: Number,
    hra: Number,
    allowance: Number,
    deduction: Number
  },
  costCenter: {
    type: String,
    enum: ["general", "production", "warehouse", "sales", "purchase", "admin"],
    default: "general"
  },
  assignedWarehouse: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Warehouse",
    default: null
  },
  hourlyRate: { type: Number, default: 0 },
  dailyLabourRate: { type: Number, default: 0 }
});

module.exports = mongoose.model("Employee", schema);