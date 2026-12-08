const mongoose = require("mongoose");

const purchaseInvoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: { type: String, required: true, unique: true },
    supplierInvoiceNo: { type: String, default: "" },
    grnId: { type: mongoose.Schema.Types.ObjectId, ref: "GoodsReceivedNote", default: null },
    poId: { type: mongoose.Schema.Types.ObjectId, ref: "PurchaseOrder", default: null },
    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: "Supplier", required: true },
    invoiceDate: { type: Date, default: Date.now },
    dueDate: { type: Date, default: null },
    items: [
      {
        rawMaterialId: { type: mongoose.Schema.Types.ObjectId, ref: "RawMaterial", required: true },
        quantity: { type: Number, required: true, min: 0 },
        unitPrice: { type: Number, required: true, min: 0 },
        gstRate: { type: Number, default: 18 },
        taxAmount: { type: Number, default: 0 },
        total: { type: Number, default: 0 }
      }
    ],
    subtotal: { type: Number, default: 0 },
    cgst: { type: Number, default: 0 },
    sgst: { type: Number, default: 0 },
    igst: { type: Number, default: 0 },
    grandTotal: { type: Number, default: 0 },
    paidAmount: { type: Number, default: 0 },
    balanceDue: { type: Number, default: 0 },
    status: { type: String, enum: ["Unpaid", "Partial", "Paid"], default: "Unpaid" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
  },
  { timestamps: true }
);

module.exports = mongoose.model("PurchaseInvoice", purchaseInvoiceSchema);
