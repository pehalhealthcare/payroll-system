const mongoose = require("mongoose");

const productionCompletionSchema = new mongoose.Schema(
  {
    completionNumber: { type: String, required: true, unique: true },
    productionOrderId: { type: mongoose.Schema.Types.ObjectId, ref: "ProductionOrder", required: true },
    warehouseId: { type: mongoose.Schema.Types.ObjectId, ref: "Warehouse", required: true },
    goodQuantity: { type: Number, required: true, min: 0 },
    wastageQuantity: { type: Number, default: 0, min: 0 },
    scrapQuantity: { type: Number, default: 0, min: 0 },
    scrapNotes: { type: String, default: "" },
    batchNumber: { type: String, default: "DEFAULT" },
    unitCost: { type: Number, default: 0 },
    totalCost: { type: Number, default: 0 },
    completedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    completedAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

module.exports = mongoose.model("ProductionCompletion", productionCompletionSchema);
