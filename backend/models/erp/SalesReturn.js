const mongoose = require("mongoose");

const salesReturnSchema = new mongoose.Schema(
  {
    returnNumber: { type: String, required: true, unique: true },
    invoiceId: { type: mongoose.Schema.Types.ObjectId, ref: "SalesInvoice", default: null },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: "Customer", required: true },
    warehouseId: { type: mongoose.Schema.Types.ObjectId, ref: "Warehouse", required: true },
    items: [
      {
        itemType: { type: String, enum: ["RawMaterial", "FinishedGood"], required: true },
        itemId: { type: mongoose.Schema.Types.ObjectId, required: true, refPath: "items.itemType" },
        batchNumber: { type: String, default: "DEFAULT" },
        quantity: { type: Number, required: true, min: 0.0001 },
        unitPrice: { type: Number, default: 0 },
        condition: { type: String, default: "Good" }
      }
    ],
    totalAmount: { type: Number, default: 0 },
    inspectionStatus: {
      type: String,
      enum: ["Pending", "Approved", "Rejected"],
      default: "Pending"
    },
    notes: { type: String, default: "" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    inspectedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    inspectedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

module.exports = mongoose.model("SalesReturn", salesReturnSchema);
