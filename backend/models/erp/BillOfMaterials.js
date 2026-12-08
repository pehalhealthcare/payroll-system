const mongoose = require("mongoose");

const bomSchema = new mongoose.Schema(
  {
    bomCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
    finishedGoodId: { type: mongoose.Schema.Types.ObjectId, ref: "FinishedGood", required: true },
    version: { type: String, default: "1.0" },
    outputQuantity: { type: Number, required: true, min: 0.0001, default: 1 },
    rawMaterials: [
      {
        rawMaterialId: { type: mongoose.Schema.Types.ObjectId, ref: "RawMaterial", required: true },
        quantity: { type: Number, required: true, min: 0.0001 },
        wastagePercent: { type: Number, default: 0, min: 0, max: 100 }
      }
    ],
    estimatedLabourCost: { type: Number, default: 0, min: 0 },
    estimatedOverheadCost: { type: Number, default: 0, min: 0 },
    notes: { type: String, default: "" },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model("BillOfMaterials", bomSchema);
