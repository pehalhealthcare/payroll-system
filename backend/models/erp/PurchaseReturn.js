const mongoose = require("mongoose");

const purchaseReturnSchema = new mongoose.Schema(
  {
    returnNumber: { type: String, required: true, unique: true },
    grnId: { type: mongoose.Schema.Types.ObjectId, ref: "GoodsReceivedNote", default: null },
    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: "Supplier", required: true },
    warehouseId: { type: mongoose.Schema.Types.ObjectId, ref: "Warehouse", required: true },
    items: [
      {
        rawMaterialId: { type: mongoose.Schema.Types.ObjectId, ref: "RawMaterial", required: true },
        batchNumber: { type: String, default: "DEFAULT" },
        quantity: { type: Number, required: true, min: 0.0001 },
        unitPrice: { type: Number, default: 0 },
        reason: { type: String, default: "" }
      }
    ],
    totalAmount: { type: Number, default: 0 },
    status: { type: String, enum: ["Draft", "Approved"], default: "Draft" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    approvedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

module.exports = mongoose.model("PurchaseReturn", purchaseReturnSchema);
