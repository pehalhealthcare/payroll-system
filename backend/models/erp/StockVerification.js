const mongoose = require("mongoose");

const stockVerificationSchema = new mongoose.Schema(
  {
    verificationNumber: { type: String, required: true, unique: true },
    warehouseId: { type: mongoose.Schema.Types.ObjectId, ref: "Warehouse", required: true },
    items: [
      {
        itemType: { type: String, enum: ["RawMaterial", "FinishedGood"], required: true },
        itemId: { type: mongoose.Schema.Types.ObjectId, required: true, refPath: "items.itemType" },
        batchNumber: { type: String, default: "DEFAULT" },
        systemQty: { type: Number, required: true },
        physicalQty: { type: Number, required: true, min: 0 },
        variance: { type: Number, required: true }
      }
    ],
    notes: { type: String, default: "" },
    status: { type: String, enum: ["Draft", "Approved"], default: "Draft" },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    approvedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

module.exports = mongoose.model("StockVerification", stockVerificationSchema);
