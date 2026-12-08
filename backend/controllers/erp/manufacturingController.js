const FinishedGood = require("../../models/erp/FinishedGood");
const BillOfMaterials = require("../../models/erp/BillOfMaterials");
const ProductionOrder = require("../../models/erp/ProductionOrder");
const MaterialIssue = require("../../models/erp/MaterialIssue");
const ProductionCompletion = require("../../models/erp/ProductionCompletion");
const RawMaterial = require("../../models/erp/RawMaterial");
const Employee = require("../../models/Employee");
const { adjustStock } = require("../../services/stockService");
const { generateDocNumber, logAudit } = require("../../utils/erpHelpers");

// ================= FINISHED GOODS =================
exports.getFinishedGoods = async (req, res) => {
  try {
    const list = await FinishedGood.find()
      .populate("defaultWarehouse", "code name")
      .sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ msg: "Failed to fetch finished goods" });
  }
};

exports.createFinishedGood = async (req, res) => {
  try {
    const { itemCode, sku, name, category, description, unit, sellingPrice, standardCost, minStockLevel, defaultWarehouse, storageLocation, hsnCode, gstRate } = req.body;
    if (!name || !category) {
      return res.status(400).json({ msg: "Product name and category are required" });
    }
    const finalCode = itemCode && itemCode.trim()
      ? itemCode.toUpperCase().trim()
      : await generateDocNumber("FG", FinishedGood, "itemCode");
    const finalSku = sku && sku.trim()
      ? sku.toUpperCase().trim()
      : await generateDocNumber("SKU-FG", FinishedGood, "sku");

    const dup = await FinishedGood.findOne({ $or: [{ itemCode: finalCode }, { sku: finalSku }] });
    if (dup) return res.status(400).json({ msg: "Item code or SKU already exists" });

    const fg = await FinishedGood.create({
      itemCode: finalCode,
      sku: finalSku,
      name,
      category,
      description,
      unit: unit || "pcs",
      sellingPrice: Math.max(0, Number(sellingPrice) || 0),
      standardCost: Math.max(0, Number(standardCost) || 0),
      currentStock: 0,
      minStockLevel: Math.max(0, Number(minStockLevel) || 0),
      defaultWarehouse: defaultWarehouse || null,
      storageLocation: storageLocation || "",
      hsnCode: hsnCode || "",
      gstRate: gstRate !== undefined && gstRate !== "" && !Number.isNaN(Number(gstRate)) ? Math.max(0, Number(gstRate)) : 18
    });
    res.status(201).json(fg);
  } catch (err) {
    res.status(500).json({ msg: err.message || "Failed to create finished good" });
  }
};

exports.updateFinishedGood = async (req, res) => {
  try {
    const allowed = { ...req.body };
    delete allowed.currentStock;
    const updated = await FinishedGood.findByIdAndUpdate(req.params.id, allowed, { new: true })
      .populate("defaultWarehouse", "code name");
    if (!updated) return res.status(404).json({ msg: "Finished good not found" });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ msg: "Failed to update finished good" });
  }
};

// ================= BILL OF MATERIALS (BOM) =================
exports.getBOMs = async (req, res) => {
  try {
    const list = await BillOfMaterials.find()
      .populate("finishedGoodId", "itemCode name unit")
      .populate("rawMaterials.rawMaterialId", "itemCode name unit purchasePrice currentStock")
      .sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ msg: "Failed to fetch BOMs" });
  }
};

exports.createBOM = async (req, res) => {
  try {
    const { bomCode, finishedGoodId, version, outputQuantity, rawMaterials, estimatedLabourCost, estimatedOverheadCost, notes } = req.body;
    if (!finishedGoodId || !rawMaterials?.length) {
      return res.status(400).json({ msg: "Finished good and raw materials are required" });
    }
    const code = bomCode ? bomCode.toUpperCase().trim() : await generateDocNumber("BOM", BillOfMaterials, "bomCode");
    const dup = await BillOfMaterials.findOne({ bomCode: code });
    if (dup) return res.status(400).json({ msg: "BOM code already exists" });

    const bom = await BillOfMaterials.create({
      bomCode: code,
      finishedGoodId,
      version: version || "1.0",
      outputQuantity: Math.max(1, Number(outputQuantity) || 1),
      rawMaterials,
      estimatedLabourCost: Math.max(0, Number(estimatedLabourCost) || 0),
      estimatedOverheadCost: Math.max(0, Number(estimatedOverheadCost) || 0),
      notes
    });
    res.status(201).json(bom);
  } catch (err) {
    res.status(500).json({ msg: err.message || "Failed to create BOM" });
  }
};

// ================= PRODUCTION ORDERS =================
exports.getProductionOrders = async (req, res) => {
  try {
    const list = await ProductionOrder.find()
      .populate("finishedGoodId", "itemCode name unit")
      .populate("bomId", "bomCode outputQuantity rawMaterials")
      .populate("sourceWarehouseId", "code name")
      .populate("targetWarehouseId", "code name")
      .populate("assignedEmployees.employeeId", "name department designation")
      .sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ msg: "Failed to fetch production orders" });
  }
};

exports.createProductionOrder = async (req, res) => {
  try {
    const {
      finishedGoodId, bomId, targetQuantity, plannedStartDate, plannedEndDate,
      sourceWarehouseId, targetWarehouseId, assignedEmployees, overheadCost, notes
    } = req.body;

    if (!finishedGoodId || !bomId || !targetQuantity || !sourceWarehouseId || !targetWarehouseId) {
      return res.status(400).json({ msg: "Finished good, BOM, target quantity, and warehouses are required" });
    }

    const bom = await BillOfMaterials.findById(bomId);
    if (!bom) return res.status(404).json({ msg: "BOM not found" });

    // Calculate labour cost from assigned employees
    let computedLabourCost = 0;
    const staff = [];
    if (Array.isArray(assignedEmployees)) {
      for (const ae of assignedEmployees) {
        if (!ae.employeeId) continue;
        const emp = await Employee.findById(ae.employeeId);
        const hours = Number(ae.hoursWorked) || 0;
        let cost = Number(ae.labourCost) || 0;
        if (!cost && emp && hours > 0) {
          const hourly = emp.hourlyRate || ((emp.basic || emp.salaryStructure?.basic || 0) / (26 * 8));
          cost = Math.round(hourly * hours * 100) / 100;
        }
        computedLabourCost += cost;
        staff.push({
          employeeId: ae.employeeId,
          role: ae.role || emp?.designation || "Operator",
          hoursWorked: hours,
          labourCost: cost
        });
      }
    }

    const scale = Number(targetQuantity) / (bom.outputQuantity || 1);
    const estLabour = computedLabourCost || (bom.estimatedLabourCost || 0) * scale;
    const estOverhead = Number(overheadCost) || (bom.estimatedOverheadCost || 0) * scale;

    const orderNumber = await generateDocNumber("PRD", ProductionOrder, "orderNumber");
    const po = await ProductionOrder.create({
      orderNumber,
      finishedGoodId,
      bomId,
      targetQuantity: Number(targetQuantity),
      wipQuantity: 0,
      completedQuantity: 0,
      plannedStartDate: plannedStartDate || new Date(),
      plannedEndDate: plannedEndDate || null,
      sourceWarehouseId,
      targetWarehouseId,
      assignedEmployees: staff,
      labourCost: estLabour,
      overheadCost: estOverhead,
      notes,
      status: "Planned",
      createdBy: req.user.id
    });

    await logAudit({ userId: req.user.id, action: "CREATE_PRODUCTION_ORDER", module: "manufacturing", entityType: "ProductionOrder", entityId: po._id, documentNumber: orderNumber });
    res.status(201).json(po);
  } catch (err) {
    res.status(500).json({ msg: err.message || "Failed to create production order" });
  }
};

// ================= MATERIAL ISSUE FOR PRODUCTION =================
exports.getMaterialIssues = async (req, res) => {
  try {
    const list = await MaterialIssue.find()
      .populate("productionOrderId", "orderNumber targetQuantity")
      .populate("warehouseId", "code name")
      .populate("items.rawMaterialId", "itemCode name unit")
      .populate("issuedBy", "name")
      .sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ msg: "Failed to fetch material issues" });
  }
};

exports.issueMaterialForProduction = async (req, res) => {
  try {
    const { productionOrderId, warehouseId, items, notes } = req.body;
    if (!productionOrderId || !items?.length) {
      return res.status(400).json({ msg: "Production order and items are required" });
    }
    const order = await ProductionOrder.findById(productionOrderId);
    if (!order) return res.status(404).json({ msg: "Production order not found" });
    if (order.status === "Completed" || order.status === "Cancelled") {
      return res.status(400).json({ msg: `Cannot issue materials to ${order.status} order` });
    }

    const whId = warehouseId || order.sourceWarehouseId;
    const issueNumber = await generateDocNumber("MIS", MaterialIssue, "issueNumber");

    let totalIssueCost = 0;
    const enrichedItems = [];

    for (const item of items) {
      const rm = await RawMaterial.findById(item.rawMaterialId);
      const unitCost = Number(item.unitCost) || rm?.purchasePrice || 0;
      const qty = Number(item.issuedQty);

      await adjustStock({
        itemType: "RawMaterial",
        itemId: item.rawMaterialId,
        warehouseId: whId,
        batchNumber: item.batchNumber || "DEFAULT",
        quantityChange: -qty,
        unitCost,
        transactionType: "PRODUCTION_ISSUE",
        referenceDocType: "MaterialIssue",
        referenceDocId: order._id,
        referenceDocNumber: issueNumber,
        notes: notes || `Issued to ${order.orderNumber}`,
        performedBy: req.user.id
      });

      totalIssueCost += qty * unitCost;
      enrichedItems.push({
        rawMaterialId: item.rawMaterialId,
        batchNumber: item.batchNumber || "DEFAULT",
        issuedQty: qty,
        unitCost
      });
    }

    const issue = await MaterialIssue.create({
      issueNumber,
      productionOrderId,
      warehouseId: whId,
      items: enrichedItems,
      totalCost: totalIssueCost,
      notes,
      issuedBy: req.user.id
    });

    order.materialCost = (order.materialCost || 0) + totalIssueCost;
    order.totalProductionCost = order.materialCost + (order.labourCost || 0) + (order.overheadCost || 0);
    if (order.status === "Planned") {
      order.status = "In_Progress";
      order.wipQuantity = order.targetQuantity - order.completedQuantity;
    }
    await order.save();

    await logAudit({ userId: req.user.id, action: "ISSUE_PRODUCTION_MATERIAL", module: "manufacturing", entityType: "MaterialIssue", entityId: issue._id, documentNumber: issueNumber });
    res.status(201).json(issue);
  } catch (err) {
    res.status(400).json({ msg: err.message || "Failed to issue material" });
  }
};

// ================= PRODUCTION COMPLETION & WASTAGE =================
exports.getProductionCompletions = async (req, res) => {
  try {
    const list = await ProductionCompletion.find()
      .populate("productionOrderId", "orderNumber finishedGoodId")
      .populate("warehouseId", "code name")
      .populate("completedBy", "name")
      .sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ msg: "Failed to fetch production completions" });
  }
};

exports.completeProduction = async (req, res) => {
  try {
    const { productionOrderId, warehouseId, goodQuantity, wastageQuantity, scrapQuantity, scrapNotes, batchNumber } = req.body;
    const goodQty = Number(goodQuantity) || 0;
    const wasteQty = Number(wastageQuantity) || 0;
    const scrapQty = Number(scrapQuantity) || 0;

    if (!productionOrderId || goodQty <= 0) {
      return res.status(400).json({ msg: "Production order and positive good quantity are required" });
    }

    const order = await ProductionOrder.findById(productionOrderId);
    if (!order) return res.status(404).json({ msg: "Production order not found" });
    if (order.status === "Completed" || order.status === "Cancelled") {
      return res.status(400).json({ msg: `Production order is already ${order.status}` });
    }

    const whId = warehouseId || order.targetWarehouseId;
    const completionNumber = await generateDocNumber("CMP", ProductionCompletion, "completionNumber");
    const totalCost = (order.materialCost || 0) + (order.labourCost || 0) + (order.overheadCost || 0);
    const totalProducedSoFar = (order.completedQuantity || 0) + goodQty;
    const unitCost = totalProducedSoFar > 0 ? Math.round((totalCost / totalProducedSoFar) * 100) / 100 : 0;

    await adjustStock({
      itemType: "FinishedGood",
      itemId: order.finishedGoodId,
      warehouseId: whId,
      batchNumber: batchNumber || completionNumber,
      quantityChange: goodQty,
      unitCost,
      transactionType: "PRODUCTION_RECEIPT",
      referenceDocType: "ProductionCompletion",
      referenceDocId: order._id,
      referenceDocNumber: completionNumber,
      notes: `Production output from ${order.orderNumber} (Wastage: ${wasteQty}, Scrap: ${scrapQty})`,
      performedBy: req.user.id
    });

    const completion = await ProductionCompletion.create({
      completionNumber,
      productionOrderId,
      warehouseId: whId,
      goodQuantity: goodQty,
      wastageQuantity: wasteQty,
      scrapQuantity: scrapQty,
      scrapNotes: scrapNotes || "",
      batchNumber: batchNumber || completionNumber,
      unitCost,
      totalCost: goodQty * unitCost,
      completedBy: req.user.id
    });

    order.completedQuantity = totalProducedSoFar;
    order.wipQuantity = Math.max(0, order.targetQuantity - order.completedQuantity);
    order.totalProductionCost = totalCost;
    order.unitCost = unitCost;
    if (order.completedQuantity >= order.targetQuantity) {
      order.status = "Completed";
    } else {
      order.status = "In_Progress";
    }
    await order.save();

    if (unitCost > 0) {
      await FinishedGood.findByIdAndUpdate(order.finishedGoodId, { standardCost: unitCost });
    }

    await logAudit({ userId: req.user.id, action: "COMPLETE_PRODUCTION", module: "manufacturing", entityType: "ProductionCompletion", entityId: completion._id, documentNumber: completionNumber });
    res.status(201).json(completion);
  } catch (err) {
    res.status(400).json({ msg: err.message || "Failed to complete production" });
  }
};
