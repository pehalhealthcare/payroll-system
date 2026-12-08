const mongoose = require("mongoose");

const stockTransferSchema = new mongoose.Schema(
  {
    transferNumber: { type: String, required: true, unique: true },
    fromWarehouseId: { type: mongoose.Schema.Types.ObjectId, ref: "Warehouse", required: true },
    toWarehouseId: { type: mongoose.Schema.Types.ObjectId, ref: "Warehouse", required: true },
    items: [
      {
        itemType: { type: String, enum: ["RawMaterial", "FinishedGood"], required: true },
        itemId: { type: mongoose.Schema.Types.ObjectId, required: true, refPath: "items.itemType" },
        batchNumber: { type: String, default: "DEFAULT" },
        quantity: { type: Number, required: true, min: 0.0001 }
      }
    ],
    notes: { type: String, default: "" },
    status: { type: String, enum: ["Draft", "Completed", "Cancelled"], default: "Completed" },
    transferredBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    completedAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

module.exports = mongoose.model("StockTransfer", stockTransferSchema);
