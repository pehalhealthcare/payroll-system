const mongoose = require("mongoose");

const grnSchema = new mongoose.Schema(
  {
    grnNumber: { type: String, required: true, unique: true },
    poId: { type: mongoose.Schema.Types.ObjectId, ref: "PurchaseOrder", required: true },
    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: "Supplier", required: true },
    warehouseId: { type: mongoose.Schema.Types.ObjectId, ref: "Warehouse", required: true },
    receivedDate: { type: Date, default: Date.now },
    items: [
      {
        rawMaterialId: { type: mongoose.Schema.Types.ObjectId, ref: "RawMaterial", required: true },
        orderedQty: { type: Number, default: 0 },
        receivedQty: { type: Number, required: true, min: 0 },
        acceptedQty: { type: Number, required: true, min: 0 },
        rejectedQty: { type: Number, default: 0, min: 0 },
        batchNumber: { type: String, default: "DEFAULT" },
        lotNumber: { type: String, default: "" },
        unitPrice: { type: Number, default: 0 }
      }
    ],
    notes: { type: String, default: "" },
    status: {
      type: String,
      enum: ["Pending_Approval", "Approved", "Rejected"],
      default: "Pending_Approval"
    },
    inspectedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    approvedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

module.exports = mongoose.model("GoodsReceivedNote", grnSchema);
