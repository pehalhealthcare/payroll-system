const mongoose = require("mongoose");

const rawMaterialSchema = new mongoose.Schema(
  {
    itemCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
    sku: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    unit: { type: String, required: true, trim: true, default: "kg" },
    purchasePrice: { type: Number, required: true, min: 0, default: 0 },
    sellingPrice: { type: Number, required: true, min: 0, default: 0 },
    openingStock: { type: Number, default: 0, min: 0 },
    currentStock: { type: Number, default: 0, min: 0 },
    minStockLevel: { type: Number, default: 0, min: 0 },
    defaultWarehouse: { type: mongoose.Schema.Types.ObjectId, ref: "Warehouse", default: null },
    storageLocation: { type: String, default: "" },
    hsnCode: { type: String, default: "" },
    gstRate: { type: Number, default: 18, min: 0, max: 100 },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model("RawMaterial", rawMaterialSchema);
