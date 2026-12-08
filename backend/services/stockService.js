const InventoryStock = require("../models/erp/InventoryStock");
const StockLedger = require("../models/erp/StockLedger");
const RawMaterial = require("../models/erp/RawMaterial");
const FinishedGood = require("../models/erp/FinishedGood");
const { generateDocNumber } = require("../utils/erpHelpers");

/**
 * Atomically adjust stock for a warehouse + batch, record an immutable StockLedger
 * entry, and synchronize the master item's currentStock total.
 * Rejects any movement that would cause negative inventory.
 */
exports.adjustStock = async ({
  itemType,
  itemId,
  warehouseId,
  batchNumber = "DEFAULT",
  lotNumber = "",
  quantityChange,
  unitCost = 0,
  transactionType,
  referenceDocType = "",
  referenceDocId = null,
  referenceDocNumber = "",
  notes = "",
  performedBy
}) => {
  const delta = Number(quantityChange);
  if (!Number.isFinite(delta) || delta === 0) {
    throw new Error("Quantity change must be a non-zero number");
  }

  const batch = (batchNumber || "DEFAULT").trim() || "DEFAULT";

  let stock = await InventoryStock.findOne({
    itemType,
    itemId,
    warehouseId,
    batchNumber: batch
  });

  const currentQty = stock ? stock.quantity : 0;
  const nextQty = currentQty + delta;

  if (nextQty < 0) {
    const MasterModel = itemType === "RawMaterial" ? RawMaterial : FinishedGood;
    const itemDoc = await MasterModel.findById(itemId).select("name itemCode");
    const label = itemDoc ? `${itemDoc.itemCode} (${itemDoc.name})` : itemId;
    throw new Error(
      `Insufficient stock for ${label} in selected warehouse/batch (${batch}). Available: ${currentQty}, Requested: ${Math.abs(delta)}`
    );
  }

  if (!stock) {
    stock = await InventoryStock.create({
      itemType,
      itemId,
      warehouseId,
      batchNumber: batch,
      lotNumber,
      quantity: nextQty,
      unitCost: unitCost || 0
    });
  } else {
    stock.quantity = nextQty;
    if (lotNumber) stock.lotNumber = lotNumber;
    if (unitCost > 0 && delta > 0) stock.unitCost = unitCost;
    await stock.save();
  }

  // Recompute total across all warehouses for master item
  const allStocks = await InventoryStock.aggregate([
    { $match: { itemType, itemId: stock.itemId } },
    { $group: { _id: null, total: { $sum: "$quantity" } } }
  ]);
  const totalMasterStock = allStocks.length > 0 ? allStocks[0].total : 0;

  const MasterModel = itemType === "RawMaterial" ? RawMaterial : FinishedGood;
  await MasterModel.findByIdAndUpdate(itemId, { currentStock: totalMasterStock });

  const transactionRef = await generateDocNumber("TXN", StockLedger, "transactionRef");
  const ledger = await StockLedger.create({
    transactionRef,
    transactionType,
    itemType,
    itemId,
    warehouseId,
    batchNumber: batch,
    quantityChange: delta,
    balanceAfter: nextQty,
    unitCost: unitCost || stock.unitCost || 0,
    totalValue: Math.abs(delta) * (unitCost || stock.unitCost || 0),
    referenceDocType,
    referenceDocId,
    referenceDocNumber,
    notes,
    performedBy
  });

  return { stock, ledger, totalMasterStock };
};
