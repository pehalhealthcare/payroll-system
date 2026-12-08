const Warehouse = require("../../models/erp/Warehouse");
const RawMaterial = require("../../models/erp/RawMaterial");
const InventoryStock = require("../../models/erp/InventoryStock");
const StockLedger = require("../../models/erp/StockLedger");
const StockTransfer = require("../../models/erp/StockTransfer");
const StockVerification = require("../../models/erp/StockVerification");
const { adjustStock } = require("../../services/stockService");
const { generateDocNumber, logAudit } = require("../../utils/erpHelpers");

// ================= WAREHOUSES =================
exports.getWarehouses = async (req, res) => {
  try {
    const list = await Warehouse.find().populate("managerId", "name email").sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ msg: "Failed to fetch warehouses" });
  }
};

exports.createWarehouse = async (req, res) => {
  try {
    const { code, name, location, address, managerId } = req.body;
    if (!name) return res.status(400).json({ msg: "Warehouse name is required" });

    const whCode = code && code.trim()
      ? code.toUpperCase().trim()
      : await generateDocNumber("WH", Warehouse, "code");

    const exists = await Warehouse.findOne({ code: whCode });
    if (exists) return res.status(400).json({ msg: "Warehouse code already exists" });

    const wh = await Warehouse.create({ code: whCode, name, location, address, managerId: managerId || null });
    await logAudit({ userId: req.user.id, action: "CREATE_WAREHOUSE", module: "inventory", entityType: "Warehouse", entityId: wh._id, documentNumber: wh.code });
    res.status(201).json(wh);
  } catch (err) {
    res.status(500).json({ msg: err.message || "Failed to create warehouse" });
  }
};

exports.updateWarehouse = async (req, res) => {
  try {
    const wh = await Warehouse.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!wh) return res.status(404).json({ msg: "Warehouse not found" });
    res.json(wh);
  } catch (err) {
    res.status(500).json({ msg: "Failed to update warehouse" });
  }
};

// ================= RAW MATERIALS =================
exports.getRawMaterials = async (req, res) => {
  try {
    const list = await RawMaterial.find()
      .populate("defaultWarehouse", "code name")
      .sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ msg: "Failed to fetch raw materials" });
  }
};

exports.createRawMaterial = async (req, res) => {
  try {
    const {
      itemCode, sku, name, category, description, unit,
      purchasePrice, sellingPrice, openingStock, minStockLevel,
      defaultWarehouse, storageLocation, hsnCode, gstRate, batchNumber
    } = req.body;

    if (!name || !category) {
      return res.status(400).json({ msg: "Material name and category are required" });
    }

    const finalCode = itemCode && itemCode.trim()
      ? itemCode.toUpperCase().trim()
      : await generateDocNumber("RM", RawMaterial, "itemCode");
    const finalSku = sku && sku.trim()
      ? sku.toUpperCase().trim()
      : await generateDocNumber("SKU-RM", RawMaterial, "sku");

    const dup = await RawMaterial.findOne({ $or: [{ itemCode: finalCode }, { sku: finalSku }] });
    if (dup) return res.status(400).json({ msg: "Item code or SKU already exists" });

    const opening = Math.max(0, Number(openingStock) || 0);
    if (opening > 0 && !defaultWarehouse) {
      return res.status(400).json({ msg: "Default warehouse is required when opening stock > 0" });
    }

    const material = await RawMaterial.create({
      itemCode: finalCode,
      sku: finalSku,
      name,
      category,
      description,
      unit: unit || "kg",
      purchasePrice: Math.max(0, Number(purchasePrice) || 0),
      sellingPrice: Math.max(0, Number(sellingPrice) || 0),
      openingStock: opening,
      currentStock: 0,
      minStockLevel: Math.max(0, Number(minStockLevel) || 0),
      defaultWarehouse: defaultWarehouse || null,
      storageLocation: storageLocation || "",
      hsnCode: hsnCode || "",
      gstRate: gstRate !== undefined && gstRate !== "" && !Number.isNaN(Number(gstRate)) ? Math.max(0, Number(gstRate)) : 18
    });

    if (opening > 0 && defaultWarehouse) {
      await adjustStock({
        itemType: "RawMaterial",
        itemId: material._id,
        warehouseId: defaultWarehouse,
        batchNumber: batchNumber || "OPENING",
        quantityChange: opening,
        unitCost: Number(purchasePrice) || 0,
        transactionType: "OPENING",
        referenceDocType: "RawMaterial",
        referenceDocId: material._id,
        referenceDocNumber: material.itemCode,
        notes: "Opening stock",
        performedBy: req.user.id
      });
    }

    const updated = await RawMaterial.findById(material._id).populate("defaultWarehouse", "code name");
    await logAudit({ userId: req.user.id, action: "CREATE_RAW_MATERIAL", module: "inventory", entityType: "RawMaterial", entityId: material._id, documentNumber: material.itemCode });
    res.status(201).json(updated);
  } catch (err) {
    res.status(500).json({ msg: err.message || "Failed to create raw material" });
  }
};

exports.updateRawMaterial = async (req, res) => {
  try {
    const allowed = { ...req.body };
    delete allowed.currentStock; // Stock must only change via stockService
    delete allowed.openingStock;
    const updated = await RawMaterial.findByIdAndUpdate(req.params.id, allowed, { new: true })
      .populate("defaultWarehouse", "code name");
    if (!updated) return res.status(404).json({ msg: "Raw material not found" });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ msg: err.message || "Failed to update raw material" });
  }
};

// ================= INVENTORY STOCK & LEDGER =================
exports.getInventoryStock = async (req, res) => {
  try {
    const filter = {};
    if (req.query.warehouseId) filter.warehouseId = req.query.warehouseId;
    if (req.query.itemType) filter.itemType = req.query.itemType;

    const stocks = await InventoryStock.find(filter)
      .populate("warehouseId", "code name location")
      .populate("itemId", "itemCode sku name unit purchasePrice sellingPrice standardCost minStockLevel")
      .sort({ updatedAt: -1 });
    res.json(stocks);
  } catch (err) {
    res.status(500).json({ msg: "Failed to fetch inventory stock" });
  }
};

exports.getStockLedger = async (req, res) => {
  try {
    const filter = {};
    if (req.query.warehouseId) filter.warehouseId = req.query.warehouseId;
    if (req.query.itemType) filter.itemType = req.query.itemType;
    if (req.query.transactionType) filter.transactionType = req.query.transactionType;

    const ledger = await StockLedger.find(filter)
      .populate("warehouseId", "code name")
      .populate("itemId", "itemCode name unit")
      .populate("performedBy", "name role")
      .sort({ createdAt: -1 })
      .limit(300);
    res.json(ledger);
  } catch (err) {
    res.status(500).json({ msg: "Failed to fetch stock ledger" });
  }
};

exports.adjustStockManual = async (req, res) => {
  try {
    const { itemType, itemId, warehouseId, batchNumber, quantityChange, unitCost, notes } = req.body;
    if (!itemType || !itemId || !warehouseId || !quantityChange) {
      return res.status(400).json({ msg: "itemType, itemId, warehouseId, and quantityChange are required" });
    }
    const result = await adjustStock({
      itemType,
      itemId,
      warehouseId,
      batchNumber: batchNumber || "DEFAULT",
      quantityChange: Number(quantityChange),
      unitCost: Number(unitCost) || 0,
      transactionType: "ADJUSTMENT",
      referenceDocType: "ManualAdjustment",
      notes: notes || "Manual stock adjustment",
      performedBy: req.user.id
    });
    await logAudit({
      userId: req.user.id,
      action: "STOCK_ADJUSTMENT",
      module: "inventory",
      entityType: itemType,
      entityId: itemId,
      documentNumber: result.ledger.transactionRef,
      details: { warehouseId, quantityChange, notes }
    });
    res.json(result);
  } catch (err) {
    res.status(400).json({ msg: err.message || "Stock adjustment failed" });
  }
};

// ================= STOCK TRANSFERS =================
exports.getStockTransfers = async (req, res) => {
  try {
    const list = await StockTransfer.find()
      .populate("fromWarehouseId", "code name")
      .populate("toWarehouseId", "code name")
      .populate("items.itemId", "itemCode name unit")
      .populate("transferredBy", "name")
      .sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ msg: "Failed to fetch stock transfers" });
  }
};

exports.createStockTransfer = async (req, res) => {
  try {
    const { fromWarehouseId, toWarehouseId, items, notes } = req.body;
    if (!fromWarehouseId || !toWarehouseId || !items?.length) {
      return res.status(400).json({ msg: "Source warehouse, destination warehouse, and items are required" });
    }
    if (fromWarehouseId === toWarehouseId) {
      return res.status(400).json({ msg: "Source and destination warehouses must be different" });
    }
    if (items.some((i) => !Number(i.quantity) || Number(i.quantity) <= 0)) {
      return res.status(400).json({ msg: "Transfer quantity must be greater than 0" });
    }

    const transferNumber = await generateDocNumber("TRF", StockTransfer, "transferNumber");
    const transfer = await StockTransfer.create({
      transferNumber,
      fromWarehouseId,
      toWarehouseId,
      items,
      notes,
      status: "Completed",
      transferredBy: req.user.id
    });

    for (const item of items) {
      const qty = Number(item.quantity);
      const outRes = await adjustStock({
        itemType: item.itemType,
        itemId: item.itemId,
        warehouseId: fromWarehouseId,
        batchNumber: item.batchNumber || "DEFAULT",
        quantityChange: -qty,
        transactionType: "TRANSFER_OUT",
        referenceDocType: "StockTransfer",
        referenceDocId: transfer._id,
        referenceDocNumber: transferNumber,
        notes: notes || `Transfer to warehouse`,
        performedBy: req.user.id
      });

      await adjustStock({
        itemType: item.itemType,
        itemId: item.itemId,
        warehouseId: toWarehouseId,
        batchNumber: item.batchNumber || "DEFAULT",
        quantityChange: qty,
        unitCost: outRes.stock.unitCost || 0,
        transactionType: "TRANSFER_IN",
        referenceDocType: "StockTransfer",
        referenceDocId: transfer._id,
        referenceDocNumber: transferNumber,
        notes: notes || `Transfer from warehouse`,
        performedBy: req.user.id
      });
    }

    await logAudit({ userId: req.user.id, action: "STOCK_TRANSFER", module: "inventory", entityType: "StockTransfer", entityId: transfer._id, documentNumber: transferNumber });
    res.status(201).json(transfer);
  } catch (err) {
    res.status(400).json({ msg: err.message || "Stock transfer failed" });
  }
};

// ================= PHYSICAL STOCK VERIFICATION =================
exports.getStockVerifications = async (req, res) => {
  try {
    const list = await StockVerification.find()
      .populate("warehouseId", "code name")
      .populate("items.itemId", "itemCode name unit")
      .populate("verifiedBy", "name")
      .sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ msg: "Failed to fetch stock verifications" });
  }
};

exports.createStockVerification = async (req, res) => {
  try {
    const { warehouseId, items, notes } = req.body;
    if (!warehouseId || !items?.length) {
      return res.status(400).json({ msg: "Warehouse and items are required" });
    }
    const enrichedItems = [];
    for (const item of items) {
      const stock = await InventoryStock.findOne({
        itemType: item.itemType,
        itemId: item.itemId,
        warehouseId,
        batchNumber: item.batchNumber || "DEFAULT"
      });
      const systemQty = stock ? stock.quantity : 0;
      const physicalQty = Math.max(0, Number(item.physicalQty) || 0);
      enrichedItems.push({
        ...item,
        batchNumber: item.batchNumber || "DEFAULT",
        systemQty,
        physicalQty,
        variance: physicalQty - systemQty
      });
    }
    const verificationNumber = await generateDocNumber("VER", StockVerification, "verificationNumber");
    const doc = await StockVerification.create({
      verificationNumber,
      warehouseId,
      items: enrichedItems,
      notes,
      status: "Draft",
      verifiedBy: req.user.id
    });
    res.status(201).json(doc);
  } catch (err) {
    res.status(400).json({ msg: err.message || "Failed to create stock verification" });
  }
};

exports.approveStockVerification = async (req, res) => {
  try {
    const doc = await StockVerification.findById(req.params.id);
    if (!doc) return res.status(404).json({ msg: "Verification not found" });
    if (doc.status === "Approved") return res.status(400).json({ msg: "Already approved" });

    for (const item of doc.items) {
      if (item.variance !== 0) {
        await adjustStock({
          itemType: item.itemType,
          itemId: item.itemId,
          warehouseId: doc.warehouseId,
          batchNumber: item.batchNumber || "DEFAULT",
          quantityChange: item.variance,
          transactionType: "PHYSICAL_VERIFY",
          referenceDocType: "StockVerification",
          referenceDocId: doc._id,
          referenceDocNumber: doc.verificationNumber,
          notes: "Physical stock reconciliation",
          performedBy: req.user.id
        });
      }
    }

    doc.status = "Approved";
    doc.approvedBy = req.user.id;
    doc.approvedAt = new Date();
    await doc.save();

    await logAudit({ userId: req.user.id, action: "APPROVE_STOCK_VERIFICATION", module: "inventory", entityType: "StockVerification", entityId: doc._id, documentNumber: doc.verificationNumber });
    res.json(doc);
  } catch (err) {
    res.status(400).json({ msg: err.message || "Failed to approve verification" });
  }
};
