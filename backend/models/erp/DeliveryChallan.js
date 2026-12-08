const mongoose = require("mongoose");

const deliveryChallanSchema = new mongoose.Schema(
  {
    challanNumber: { type: String, required: true, unique: true },
    soId: { type: mongoose.Schema.Types.ObjectId, ref: "SalesOrder", required: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: "Customer", required: true },
    warehouseId: { type: mongoose.Schema.Types.ObjectId, ref: "Warehouse", required: true },
    dispatchDate: { type: Date, default: Date.now },
    vehicleNumber: { type: String, default: "" },
    items: [
      {
        itemType: { type: String, enum: ["RawMaterial", "FinishedGood"], required: true },
        itemId: { type: mongoose.Schema.Types.ObjectId, required: true, refPath: "items.itemType" },
        batchNumber: { type: String, default: "DEFAULT" },
        quantity: { type: Number, required: true, min: 0.0001 }
      }
    ],
    notes: { type: String, default: "" },
    status: { type: String, enum: ["Pending", "Dispatched"], default: "Pending" },
    dispatchedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null }
  },
  { timestamps: true }
);

module.exports = mongoose.model("DeliveryChallan", deliveryChallanSchema);
