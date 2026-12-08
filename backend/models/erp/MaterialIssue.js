const mongoose = require("mongoose");

const materialIssueSchema = new mongoose.Schema(
  {
    issueNumber: { type: String, required: true, unique: true },
    productionOrderId: { type: mongoose.Schema.Types.ObjectId, ref: "ProductionOrder", required: true },
    warehouseId: { type: mongoose.Schema.Types.ObjectId, ref: "Warehouse", required: true },
    items: [
      {
        rawMaterialId: { type: mongoose.Schema.Types.ObjectId, ref: "RawMaterial", required: true },
        batchNumber: { type: String, default: "DEFAULT" },
        issuedQty: { type: Number, required: true, min: 0.0001 },
        unitCost: { type: Number, default: 0 }
      }
    ],
    totalCost: { type: Number, default: 0 },
    notes: { type: String, default: "" },
    status: { type: String, enum: ["Issued"], default: "Issued" },
    issuedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    issuedAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

module.exports = mongoose.model("MaterialIssue", materialIssueSchema);
