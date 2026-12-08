const mongoose = require("mongoose");

const expenseSchema = new mongoose.Schema(
  {
    expenseNumber: { type: String, required: true, unique: true },
    category: {
      type: String,
      enum: ["Utilities", "Rent", "Maintenance", "Transport", "Production_Overhead", "Office", "Other"],
      default: "Other"
    },
    description: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0.01 },
    date: { type: Date, default: Date.now },
    paymentMode: {
      type: String,
      enum: ["Cash", "Bank", "UPI", "Cheque", "NEFT"],
      default: "Bank"
    },
    referenceNumber: { type: String, default: "" },
    recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Expense", expenseSchema);
