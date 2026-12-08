const Supplier = require("../../models/erp/Supplier");
const PurchaseRequisition = require("../../models/erp/PurchaseRequisition");
const SupplierQuotation = require("../../models/erp/SupplierQuotation");
const PurchaseOrder = require("../../models/erp/PurchaseOrder");
const GoodsReceivedNote = require("../../models/erp/GoodsReceivedNote");
const PurchaseInvoice = require("../../models/erp/PurchaseInvoice");
const PurchaseReturn = require("../../models/erp/PurchaseReturn");
const { adjustStock } = require("../../services/stockService");
const { generateDocNumber, logAudit } = require("../../utils/erpHelpers");

// ================= SUPPLIERS =================
exports.getSuppliers = async (req, res) => {
  try {
    const list = await Supplier.find().sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ msg: "Failed to fetch suppliers" });
  }
};

exports.createSupplier = async (req, res) => {
  try {
    const { code, companyName, contactPerson, phone, email, gstin, address, paymentTerms, openingBalance } = req.body;
    if (!companyName) return res.status(400).json({ msg: "Company name is required" });
    const supplierCode = code ? code.toUpperCase().trim() : await generateDocNumber("SUP", Supplier, "code");
    const dup = await Supplier.findOne({ code: supplierCode });
    if (dup) return res.status(400).json({ msg: "Supplier code already exists" });

    const opening = Math.max(0, Number(openingBalance) || 0);
    const supplier = await Supplier.create({
      code: supplierCode,
      companyName,
      contactPerson,
      phone,
      email,
      gstin,
      address,
      paymentTerms,
      openingBalance: opening,
      outstandingBalance: opening
    });
    res.status(201).json(supplier);
  } catch (err) {
    res.status(500).json({ msg: err.message || "Failed to create supplier" });
  }
};

exports.updateSupplier = async (req, res) => {
  try {
    const updated = await Supplier.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated) return res.status(404).json({ msg: "Supplier not found" });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ msg: "Failed to update supplier" });
  }
};

// ================= PURCHASE REQUISITIONS =================
exports.getRequisitions = async (req, res) => {
  try {
    const list = await PurchaseRequisition.find()
      .populate("requestedBy", "name role")
      .populate("items.rawMaterialId", "itemCode name unit")
      .sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ msg: "Failed to fetch requisitions" });
  }
};

exports.createRequisition = async (req, res) => {
  try {
    const { department, items, notes } = req.body;
    if (!items?.length) return res.status(400).json({ msg: "At least one item is required" });
    const prNumber = await generateDocNumber("PR", PurchaseRequisition, "prNumber");
    const pr = await PurchaseRequisition.create({
      prNumber,
      requestedBy: req.user.id,
      department,
      items,
      notes,
      status: "Pending"
    });
    res.status(201).json(pr);
  } catch (err) {
    res.status(500).json({ msg: err.message || "Failed to create requisition" });
  }
};

exports.updateRequisitionStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!["Approved", "Rejected"].includes(status)) {
      return res.status(400).json({ msg: "Invalid status" });
    }
    const pr = await PurchaseRequisition.findByIdAndUpdate(
      req.params.id,
      { status, approvedBy: req.user.id, approvedAt: new Date() },
      { new: true }
    );
    if (!pr) return res.status(404).json({ msg: "Requisition not found" });
    res.json(pr);
  } catch (err) {
    res.status(500).json({ msg: "Failed to update requisition" });
  }
};

// ================= SUPPLIER QUOTATIONS =================
exports.getQuotations = async (req, res) => {
  try {
    const list = await SupplierQuotation.find()
      .populate("supplierId", "code companyName")
      .populate("items.rawMaterialId", "itemCode name unit")
      .sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ msg: "Failed to fetch quotations" });
  }
};

exports.createQuotation = async (req, res) => {
  try {
    const { supplierId, prId, items, validUntil, notes } = req.body;
    if (!supplierId || !items?.length) return res.status(400).json({ msg: "Supplier and items are required" });

    const totalAmount = items.reduce((sum, i) => {
      const base = Number(i.quantity) * Number(i.unitPrice);
      const tax = (base * (Number(i.gstRate) || 0)) / 100;
      return sum + base + tax;
    }, 0);

    const quotationNumber = await generateDocNumber("SQT", SupplierQuotation, "quotationNumber");
    const q = await SupplierQuotation.create({
      quotationNumber,
      supplierId,
      prId: prId || null,
      items,
      totalAmount,
      validUntil: validUntil || null,
      notes,
      createdBy: req.user.id
    });
    res.status(201).json(q);
  } catch (err) {
    res.status(500).json({ msg: err.message || "Failed to create quotation" });
  }
};

// ================= PURCHASE ORDERS =================
exports.getPurchaseOrders = async (req, res) => {
  try {
    const list = await PurchaseOrder.find()
      .populate("supplierId", "code companyName gstin")
      .populate("items.rawMaterialId", "itemCode name unit")
      .sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ msg: "Failed to fetch purchase orders" });
  }
};

exports.createPurchaseOrder = async (req, res) => {
  try {
    const { supplierId, prId, quotationId, expectedDate, items, notes } = req.body;
    if (!supplierId || !items?.length) return res.status(400).json({ msg: "Supplier and items are required" });

    let subtotal = 0;
    let taxTotal = 0;
    const computedItems = items.map((i) => {
      const qty = Number(i.quantity);
      const price = Number(i.unitPrice);
      const gst = Number(i.gstRate) || 0;
      const lineBase = qty * price;
      const taxAmount = (lineBase * gst) / 100;
      subtotal += lineBase;
      taxTotal += taxAmount;
      return {
        rawMaterialId: i.rawMaterialId,
        quantity: qty,
        receivedQty: 0,
        unitPrice: price,
        gstRate: gst,
        taxAmount,
        total: lineBase + taxAmount
      };
    });

    const poNumber = await generateDocNumber("PO", PurchaseOrder, "poNumber");
    const po = await PurchaseOrder.create({
      poNumber,
      supplierId,
      prId: prId || null,
      quotationId: quotationId || null,
      expectedDate: expectedDate || null,
      items: computedItems,
      subtotal,
      taxTotal,
      grandTotal: subtotal + taxTotal,
      notes,
      status: "Issued",
      createdBy: req.user.id
    });

    if (prId) {
      await PurchaseRequisition.findByIdAndUpdate(prId, { status: "Converted" });
    }

    await logAudit({ userId: req.user.id, action: "CREATE_PO", module: "purchase", entityType: "PurchaseOrder", entityId: po._id, documentNumber: poNumber });
    res.status(201).json(po);
  } catch (err) {
    res.status(500).json({ msg: err.message || "Failed to create purchase order" });
  }
};

// ================= GOODS RECEIVED NOTES (GRN) =================
exports.getGRNs = async (req, res) => {
  try {
    const list = await GoodsReceivedNote.find()
      .populate("poId", "poNumber")
      .populate("supplierId", "code companyName")
      .populate("warehouseId", "code name")
      .populate("items.rawMaterialId", "itemCode name unit")
      .sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ msg: "Failed to fetch GRNs" });
  }
};

exports.createGRN = async (req, res) => {
  try {
    const { poId, warehouseId, items, notes } = req.body;
    if (!poId || !warehouseId || !items?.length) {
      return res.status(400).json({ msg: "PO, warehouse, and items are required" });
    }
    const po = await PurchaseOrder.findById(poId);
    if (!po) return res.status(404).json({ msg: "Purchase order not found" });

    const grnNumber = await generateDocNumber("GRN", GoodsReceivedNote, "grnNumber");
    const grn = await GoodsReceivedNote.create({
      grnNumber,
      poId,
      supplierId: po.supplierId,
      warehouseId,
      items: items.map((i) => ({
        rawMaterialId: i.rawMaterialId,
        orderedQty: Number(i.orderedQty) || 0,
        receivedQty: Number(i.receivedQty) || 0,
        acceptedQty: Number(i.acceptedQty) || 0,
        rejectedQty: Math.max(0, (Number(i.receivedQty) || 0) - (Number(i.acceptedQty) || 0)),
        batchNumber: i.batchNumber || grnNumber,
        lotNumber: i.lotNumber || "",
        unitPrice: Number(i.unitPrice) || 0
      })),
      notes,
      status: "Pending_Approval",
      inspectedBy: req.user.id
    });

    res.status(201).json(grn);
  } catch (err) {
    res.status(500).json({ msg: err.message || "Failed to create GRN" });
  }
};

exports.approveGRN = async (req, res) => {
  try {
    const grn = await GoodsReceivedNote.findById(req.params.id);
    if (!grn) return res.status(404).json({ msg: "GRN not found" });
    if (grn.status === "Approved") return res.status(400).json({ msg: "GRN already approved" });

    const po = await PurchaseOrder.findById(grn.poId);

    for (const item of grn.items) {
      if (item.acceptedQty > 0) {
        await adjustStock({
          itemType: "RawMaterial",
          itemId: item.rawMaterialId,
          warehouseId: grn.warehouseId,
          batchNumber: item.batchNumber || grn.grnNumber,
          lotNumber: item.lotNumber || "",
          quantityChange: item.acceptedQty,
          unitCost: item.unitPrice || 0,
          transactionType: "PURCHASE_RECEIPT",
          referenceDocType: "GoodsReceivedNote",
          referenceDocId: grn._id,
          referenceDocNumber: grn.grnNumber,
          notes: `GRN Approved against PO`,
          performedBy: req.user.id
        });
      }

      if (po) {
        const poItem = po.items.find((p) => String(p.rawMaterialId) === String(item.rawMaterialId));
        if (poItem) {
          poItem.receivedQty = (poItem.receivedQty || 0) + item.acceptedQty;
        }
      }
    }

    if (po) {
      const allDone = po.items.every((i) => i.receivedQty >= i.quantity);
      const anyDone = po.items.some((i) => i.receivedQty > 0);
      po.status = allDone ? "Completed" : anyDone ? "Partially_Received" : po.status;
      await po.save();
    }

    grn.status = "Approved";
    grn.approvedBy = req.user.id;
    grn.approvedAt = new Date();
    await grn.save();

    await logAudit({ userId: req.user.id, action: "APPROVE_GRN", module: "purchase", entityType: "GoodsReceivedNote", entityId: grn._id, documentNumber: grn.grnNumber });
    res.json(grn);
  } catch (err) {
    res.status(400).json({ msg: err.message || "Failed to approve GRN" });
  }
};

// ================= PURCHASE INVOICES =================
exports.getPurchaseInvoices = async (req, res) => {
  try {
    const list = await PurchaseInvoice.find()
      .populate("supplierId", "code companyName gstin")
      .populate("poId", "poNumber")
      .populate("grnId", "grnNumber")
      .populate("items.rawMaterialId", "itemCode name unit")
      .sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ msg: "Failed to fetch purchase invoices" });
  }
};

exports.createPurchaseInvoice = async (req, res) => {
  try {
    const { supplierId, poId, grnId, supplierInvoiceNo, dueDate, items, isInterstate } = req.body;
    if (!supplierId || !items?.length) return res.status(400).json({ msg: "Supplier and items are required" });

    let subtotal = 0;
    let taxTotal = 0;
    const computedItems = items.map((i) => {
      const qty = Number(i.quantity);
      const price = Number(i.unitPrice);
      const gst = Number(i.gstRate) || 0;
      const base = qty * price;
      const taxAmount = (base * gst) / 100;
      subtotal += base;
      taxTotal += taxAmount;
      return {
        rawMaterialId: i.rawMaterialId,
        quantity: qty,
        unitPrice: price,
        gstRate: gst,
        taxAmount,
        total: base + taxAmount
      };
    });

    const grandTotal = subtotal + taxTotal;
    const invoiceNumber = await generateDocNumber("PINV", PurchaseInvoice, "invoiceNumber");

    const inv = await PurchaseInvoice.create({
      invoiceNumber,
      supplierInvoiceNo: supplierInvoiceNo || "",
      poId: poId || null,
      grnId: grnId || null,
      supplierId,
      dueDate: dueDate || null,
      items: computedItems,
      subtotal,
      cgst: isInterstate ? 0 : taxTotal / 2,
      sgst: isInterstate ? 0 : taxTotal / 2,
      igst: isInterstate ? taxTotal : 0,
      grandTotal,
      paidAmount: 0,
      balanceDue: grandTotal,
      status: "Unpaid",
      createdBy: req.user.id
    });

    await Supplier.findByIdAndUpdate(supplierId, { $inc: { outstandingBalance: grandTotal } });
    await logAudit({ userId: req.user.id, action: "CREATE_PURCHASE_INVOICE", module: "purchase", entityType: "PurchaseInvoice", entityId: inv._id, documentNumber: invoiceNumber });
    res.status(201).json(inv);
  } catch (err) {
    res.status(500).json({ msg: err.message || "Failed to create purchase invoice" });
  }
};

// ================= PURCHASE RETURNS =================
exports.getPurchaseReturns = async (req, res) => {
  try {
    const list = await PurchaseReturn.find()
      .populate("supplierId", "code companyName")
      .populate("warehouseId", "code name")
      .populate("items.rawMaterialId", "itemCode name unit")
      .sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ msg: "Failed to fetch purchase returns" });
  }
};

exports.createPurchaseReturn = async (req, res) => {
  try {
    const { grnId, supplierId, warehouseId, items } = req.body;
    if (!supplierId || !warehouseId || !items?.length) {
      return res.status(400).json({ msg: "Supplier, warehouse, and items are required" });
    }
    const totalAmount = items.reduce((s, i) => s + Number(i.quantity) * (Number(i.unitPrice) || 0), 0);
    const returnNumber = await generateDocNumber("PRT", PurchaseReturn, "returnNumber");
    const doc = await PurchaseReturn.create({
      returnNumber,
      grnId: grnId || null,
      supplierId,
      warehouseId,
      items,
      totalAmount,
      status: "Draft",
      createdBy: req.user.id
    });
    res.status(201).json(doc);
  } catch (err) {
    res.status(500).json({ msg: err.message || "Failed to create purchase return" });
  }
};

exports.approvePurchaseReturn = async (req, res) => {
  try {
    const doc = await PurchaseReturn.findById(req.params.id);
    if (!doc) return res.status(404).json({ msg: "Purchase return not found" });
    if (doc.status === "Approved") return res.status(400).json({ msg: "Already approved" });

    for (const item of doc.items) {
      await adjustStock({
        itemType: "RawMaterial",
        itemId: item.rawMaterialId,
        warehouseId: doc.warehouseId,
        batchNumber: item.batchNumber || "DEFAULT",
        quantityChange: -Number(item.quantity),
        unitCost: Number(item.unitPrice) || 0,
        transactionType: "PURCHASE_RETURN",
        referenceDocType: "PurchaseReturn",
        referenceDocId: doc._id,
        referenceDocNumber: doc.returnNumber,
        notes: item.reason || "Purchase return to supplier",
        performedBy: req.user.id
      });
    }

    doc.status = "Approved";
    doc.approvedBy = req.user.id;
    doc.approvedAt = new Date();
    await doc.save();

    if (doc.totalAmount > 0) {
      const supplier = await Supplier.findById(doc.supplierId);
      if (supplier) {
        supplier.outstandingBalance = Math.max(0, (supplier.outstandingBalance || 0) - doc.totalAmount);
        await supplier.save();
      }
    }

    await logAudit({ userId: req.user.id, action: "APPROVE_PURCHASE_RETURN", module: "purchase", entityType: "PurchaseReturn", entityId: doc._id, documentNumber: doc.returnNumber });
    res.json(doc);
  } catch (err) {
    res.status(400).json({ msg: err.message || "Failed to approve purchase return" });
  }
};
