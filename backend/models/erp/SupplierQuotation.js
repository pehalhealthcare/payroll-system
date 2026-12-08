const mongoose = require("mongoose");

const supplierQuotationSchema = new mongoose.Schema(
  {
    quotationNumber: { type: String, required: true, unique: true },
    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: "Supplier", required: true },
    prId: { type: mongoose.Schema.Types.ObjectId, ref: "PurchaseRequisition", default: null },
    items: [
      {
        rawMaterialId: { type: mongoose.Schema.Types.ObjectId, ref: "RawMaterial", required: true },
        quantity: { type: Number, required: true, min: 0.0001 },
        unitPrice: { type: Number, required: true, min: 0 },
        gstRate: { type: Number, default: 18 }
      }
    ],
    totalAmount: { type: Number, default: 0 },
    validUntil: { type: Date, default: null },
    notes: { type: String, default: "" },
    status: { type: String, enum: ["Received", "Selected", "Rejected"], default: "Received" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
  },
  { timestamps: true }
);

module.exports = mongoose.model("SupplierQuotation", supplierQuotationSchema);
