const mongoose = require("mongoose");

const salesOrderSchema = new mongoose.Schema(
  {
    soNumber: { type: String, required: true, unique: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: "Customer", required: true },
    quotationId: { type: mongoose.Schema.Types.ObjectId, ref: "SalesQuotation", default: null },
    orderDate: { type: Date, default: Date.now },
    deliveryDate: { type: Date, default: null },
    items: [
      {
        itemType: { type: String, enum: ["RawMaterial", "FinishedGood"], required: true },
        itemId: { type: mongoose.Schema.Types.ObjectId, required: true, refPath: "items.itemType" },
        quantity: { type: Number, required: true, min: 0.0001 },
        dispatchedQty: { type: Number, default: 0 },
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
      enum: ["Draft", "Confirmed", "Partially_Dispatched", "Dispatched", "Cancelled"],
      default: "Confirmed"
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
  },
  { timestamps: true }
);

module.exports = mongoose.model("SalesOrder", salesOrderSchema);
