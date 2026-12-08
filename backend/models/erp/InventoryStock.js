const mongoose = require("mongoose");

const inventoryStockSchema = new mongoose.Schema(
  {
    itemType: {
      type: String,
      enum: ["RawMaterial", "FinishedGood"],
      required: true
    },
    itemId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      refPath: "itemType"
    },
    warehouseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Warehouse",
      required: true
    },
    batchNumber: { type: String, default: "DEFAULT", trim: true },
    lotNumber: { type: String, default: "", trim: true },
    quantity: { type: Number, required: true, default: 0, min: 0 },
    unitCost: { type: Number, default: 0, min: 0 },
    expiryDate: { type: Date, default: null }
  },
  { timestamps: true }
);

inventoryStockSchema.index(
  { itemType: 1, itemId: 1, warehouseId: 1, batchNumber: 1 },
  { unique: true }
);

module.exports = mongoose.model("InventoryStock", inventoryStockSchema);
