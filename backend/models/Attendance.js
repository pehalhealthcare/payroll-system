const mongoose = require("mongoose");

const schema = new mongoose.Schema({
  employeeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"   // 🔥 YEH ADD KARNA HI HAI
  },
  date: { type: Date, default: Date.now },
  checkIn: Date,
  checkOut: Date,
  workingHours: Number,
  status: String,
  late: Boolean,
  earlyExit: Boolean,
 correctionRequested: { type: Boolean, default: false },
correctionData: {
  checkIn: Date,
  checkOut: Date,
  reason: String,
},
correctionStatus: {
  type: String,
  enum: ["Pending", "Approved", "Rejected"],
  default: null,
},
correctionRequestedAt: Date,
overtimeHours: { type: Number, default: 0 }
});

module.exports = mongoose.model("Attendance", schema);