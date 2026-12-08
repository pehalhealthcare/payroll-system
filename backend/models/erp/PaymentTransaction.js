const mongoose = require("mongoose");

const paymentTransactionSchema = new mongoose.Schema(
  {
    voucherNumber: { type: String, required: true, unique: true },
    type: {
      type: String,
      enum: ["SUPPLIER_PAYMENT", "CUSTOMER_RECEIPT", "OPERATING_EXPENSE", "PAYROLL_EXPENSE"],
      required: true
    },
    partyType: {
      type: String,
      enum: ["Supplier", "Customer", "Employee", "Other"],
      default: "Other"
    },
    partyId: { type: mongoose.Schema.Types.ObjectId, default: null },
    referenceDocType: { type: String, default: "" },
    referenceDocId: { type: mongoose.Schema.Types.ObjectId, default: null },
    amount: { type: Number, required: true, min: 0.01 },
    paymentMode: {
      type: String,
      enum: ["Cash", "Bank", "UPI", "Cheque", "NEFT"],
      default: "Bank"
    },
    bankAccount: { type: String, default: "" },
    transactionRef: { type: String, default: "" },
    date: { type: Date, default: Date.now },
    notes: { type: String, default: "" },
    recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
  },
  { timestamps: true }
);

module.exports = mongoose.model("PaymentTransaction", paymentTransactionSchema);
