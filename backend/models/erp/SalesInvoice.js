const mongoose = require("mongoose");

const salesInvoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: { type: String, required: true, unique: true },
    soId: { type: mongoose.Schema.Types.ObjectId, ref: "SalesOrder", default: null },
    challanId: { type: mongoose.Schema.Types.ObjectId, ref: "DeliveryChallan", default: null },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: "Customer", required: true },
    invoiceDate: { type: Date, default: Date.now },
    dueDate: { type: Date, default: null },
    items: [
      {
        itemType: { type: String, enum: ["RawMaterial", "FinishedGood"], required: true },
        itemId: { type: mongoose.Schema.Types.ObjectId, required: true, refPath: "items.itemType" },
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

module.exports = mongoose.model("SalesInvoice", salesInvoiceSchema);
