const mongoose = require("mongoose");

const purchaseRequisitionSchema = new mongoose.Schema(
  {
    prNumber: { type: String, required: true, unique: true },
    requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    department: { type: String, default: "" },
    items: [
      {
        rawMaterialId: { type: mongoose.Schema.Types.ObjectId, ref: "RawMaterial", required: true },
        quantity: { type: Number, required: true, min: 0.0001 },
        requiredDate: { type: Date, default: null },
        notes: { type: String, default: "" }
      }
    ],
    notes: { type: String, default: "" },
    status: {
      type: String,
      enum: ["Draft", "Pending", "Approved", "Rejected", "Converted"],
      default: "Pending"
    },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    approvedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

module.exports = mongoose.model("PurchaseRequisition", purchaseRequisitionSchema);
