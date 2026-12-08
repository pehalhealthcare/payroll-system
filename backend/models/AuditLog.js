const mongoose = require("mongoose");
module.exports = mongoose.model("AuditLog", new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  action: String,
  module: { type: String, default: "payroll" },
  entityType: String,
  entityId: mongoose.Schema.Types.ObjectId,
  documentNumber: String,
  details: mongoose.Schema.Types.Mixed,
  timestamp: { type: Date, default: Date.now }
}));