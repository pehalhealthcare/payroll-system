const mongoose = require("mongoose");

const salesQuotationSchema = new mongoose.Schema(
  {
    quotationNumber: { type: String, required: true, unique: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: "Customer", required: true },
    items: [
      {
        itemType: { type: String, enum: ["RawMaterial", "FinishedGood"], required: true },
        itemId: { type: mongoose.Schema.Types.ObjectId, required: true, refPath: "items.itemType" },
        quantity: { type: Number, required: true, min: 0.0001 },
        unitPrice: { type: Number, required: true, min: 0 },
        gstRate: { type: Number, default: 18 },
        taxAmount: { type: Number, default: 0 },
        total: { type: Number, default: 0 }
      }
    ],
    subtotal: { type: Number, default: 0 },
    taxTotal: { type: Number, default: 0 },
    grandTotal: { type: Number, default: 0 },
    validUntil: { type: Date, default: null },
    notes: { type: String, default: "" },
    status: { type: String, enum: ["Draft", "Sent", "Accepted", "Rejected"], default: "Sent" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
  },
  { timestamps: true }
);

module.exports = mongoose.model("SalesQuotation", salesQuotationSchema);
