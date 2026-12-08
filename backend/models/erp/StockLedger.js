const mongoose = require("mongoose");

const stockLedgerSchema = new mongoose.Schema(
  {
    transactionRef: { type: String, required: true, unique: true },
    transactionType: {
      type: String,
      enum: [
        "OPENING",
        "PURCHASE_RECEIPT",
        "PURCHASE_RETURN",
        "SALES_DISPATCH",
        "SALES_RETURN",
        "PRODUCTION_ISSUE",
        "PRODUCTION_RECEIPT",
        "TRANSFER_OUT",
        "TRANSFER_IN",
        "ADJUSTMENT",
        "PHYSICAL_VERIFY"
      ],
      required: true
    },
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
    batchNumber: { type: String, default: "DEFAULT" },
    quantityChange: { type: Number, required: true },
    balanceAfter: { type: Number, required: true },
    unitCost: { type: Number, default: 0 },
    totalValue: { type: Number, default: 0 },
    referenceDocType: { type: String, default: "" },
    referenceDocId: { type: mongoose.Schema.Types.ObjectId, default: null },
    referenceDocNumber: { type: String, default: "" },
    notes: { type: String, default: "" },
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
  },
  { timestamps: true }
);

stockLedgerSchema.index({ itemType: 1, itemId: 1, createdAt: -1 });
stockLedgerSchema.index({ warehouseId: 1, createdAt: -1 });

module.exports = mongoose.model("StockLedger", stockLedgerSchema);
