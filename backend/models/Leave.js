const mongoose = require("mongoose");

const leaveSchema = new mongoose.Schema({
  employeeId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  managerId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },

  type: String,
  fromDate: Date,
  toDate: Date,

  status: {
    type: String,
    enum: [
      "Pending_Manager",
      "Manager_Approved",
      "HR_Approved",
      "Approved",
      "Rejected"
    ],
    default: "Pending_Manager"
  },

  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  },
  unpaidDays: {
  type: Number,
  default: 0
},

  approvedAt: Date

}, { timestamps: true });

module.exports = mongoose.model("Leave", leaveSchema);