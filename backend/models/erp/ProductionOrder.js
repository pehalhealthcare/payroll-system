const mongoose = require("mongoose");

const productionOrderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    finishedGoodId: { type: mongoose.Schema.Types.ObjectId, ref: "FinishedGood", required: true },
    bomId: { type: mongoose.Schema.Types.ObjectId, ref: "BillOfMaterials", required: true },
    targetQuantity: { type: Number, required: true, min: 0.0001 },
    completedQuantity: { type: Number, default: 0, min: 0 },
    wipQuantity: { type: Number, default: 0, min: 0 },
    plannedStartDate: { type: Date, default: Date.now },
    plannedEndDate: { type: Date, default: null },
    sourceWarehouseId: { type: mongoose.Schema.Types.ObjectId, ref: "Warehouse", required: true },
    targetWarehouseId: { type: mongoose.Schema.Types.ObjectId, ref: "Warehouse", required: true },
    assignedEmployees: [
      {
        employeeId: { type: mongoose.Schema.Types.ObjectId, ref: "Employee", required: true },
        role: { type: String, default: "Operator" },
        hoursWorked: { type: Number, default: 0, min: 0 },
        labourCost: { type: Number, default: 0, min: 0 }
      }
    ],
    materialCost: { type: Number, default: 0 },
    labourCost: { type: Number, default: 0 },
    overheadCost: { type: Number, default: 0 },
    totalProductionCost: { type: Number, default: 0 },
    unitCost: { type: Number, default: 0 },
    notes: { type: String, default: "" },
    status: {
      type: String,
      enum: ["Planned", "Material_Issued", "In_Progress", "Completed", "Cancelled"],
      default: "Planned"
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
  },
  { timestamps: true }
);

module.exports = mongoose.model("ProductionOrder", productionOrderSchema);
