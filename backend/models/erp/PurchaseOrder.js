const mongoose = require("mongoose");

const purchaseOrderSchema = new mongoose.Schema(
  {
    poNumber: { type: String, required: true, unique: true },
    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: "Supplier", required: true },
    prId: { type: mongoose.Schema.Types.ObjectId, ref: "PurchaseRequisition", default: null },
    quotationId: { type: mongoose.Schema.Types.ObjectId, ref: "SupplierQuotation", default: null },
    orderDate: { type: Date, default: Date.now },
    expectedDate: { type: Date, default: null },
    items: [
      {
        rawMaterialId: { type: mongoose.Schema.Types.ObjectId, ref: "RawMaterial", required: true },
        quantity: { type: Number, required: true, min: 0.0001 },
        receivedQty: { type: Number, default: 0 },
        unitPrice: { type: Number, required: true, min: 0 },
        gstRate: { type: Number, default: 18 },
        taxAmount: { type: Number, default: 0 },
        total: { type: Number, default: 0 }
      }
    ],
    subtotal: { type: Number, default: 0 },
    taxTotal: { type: Number, default: 0 },
    grandTotal: { type: Number, default: 0 },
    notes: { type: String, default: "" },
    status: {
      type: String,
      enum: ["Draft", "Issued", "Partially_Received", "Completed", "Cancelled"],
      default: "Issued"
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
  },
  { timestamps: true }
);

module.exports = mongoose.model("PurchaseOrder", purchaseOrderSchema);
