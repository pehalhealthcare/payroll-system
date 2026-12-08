const Customer = require("../../models/erp/Customer");
const SalesQuotation = require("../../models/erp/SalesQuotation");
const SalesOrder = require("../../models/erp/SalesOrder");
const DeliveryChallan = require("../../models/erp/DeliveryChallan");
const SalesInvoice = require("../../models/erp/SalesInvoice");
const SalesReturn = require("../../models/erp/SalesReturn");
const { adjustStock } = require("../../services/stockService");
const { generateDocNumber, logAudit } = require("../../utils/erpHelpers");

// ================= CUSTOMERS =================
exports.getCustomers = async (req, res) => {
  try {
    const list = await Customer.find().sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ msg: "Failed to fetch customers" });
  }
};

exports.createCustomer = async (req, res) => {
  try {
    const { code, name, companyName, contactPerson, phone, email, gstin, address, creditLimit, openingBalance } = req.body;
    if (!name) return res.status(400).json({ msg: "Customer name is required" });
    const customerCode = code ? code.toUpperCase().trim() : await generateDocNumber("CUST", Customer, "code");
    const dup = await Customer.findOne({ code: customerCode });
    if (dup) return res.status(400).json({ msg: "Customer code already exists" });

    const opening = Math.max(0, Number(openingBalance) || 0);
    const customer = await Customer.create({
      code: customerCode,
      name,
      companyName,
      contactPerson,
      phone,
      email,
      gstin,
      address,
      creditLimit: Math.max(0, Number(creditLimit) || 0),
      openingBalance: opening,
      outstandingBalance: opening
    });
    res.status(201).json(customer);
  } catch (err) {
    res.status(500).json({ msg: err.message || "Failed to create customer" });
  }
};

exports.updateCustomer = async (req, res) => {
  try {
    const updated = await Customer.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated) return res.status(404).json({ msg: "Customer not found" });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ msg: "Failed to update customer" });
  }
};

// ================= SALES QUOTATIONS =================
exports.getSalesQuotations = async (req, res) => {
  try {
    const list = await SalesQuotation.find()
      .populate("customerId", "code name companyName")
      .populate("items.itemId", "itemCode name unit")
      .sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ msg: "Failed to fetch sales quotations" });
  }
};

exports.createSalesQuotation = async (req, res) => {
  try {
    const { customerId, items, validUntil, notes } = req.body;
    if (!customerId || !items?.length) return res.status(400).json({ msg: "Customer and items are required" });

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
      return { ...i, quantity: qty, unitPrice: price, gstRate: gst, taxAmount, total: base + taxAmount };
    });

    const quotationNumber = await generateDocNumber("QTN", SalesQuotation, "quotationNumber");
    const q = await SalesQuotation.create({
      quotationNumber,
      customerId,
      items: computedItems,
      subtotal,
      taxTotal,
      grandTotal: subtotal + taxTotal,
      validUntil: validUntil || null,
      notes,
      createdBy: req.user.id
    });
    res.status(201).json(q);
  } catch (err) {
    res.status(500).json({ msg: err.message || "Failed to create sales quotation" });
  }
};

// ================= SALES ORDERS =================
exports.getSalesOrders = async (req, res) => {
  try {
    const list = await SalesOrder.find()
      .populate("customerId", "code name companyName gstin")
      .populate("items.itemId", "itemCode name unit")
      .sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ msg: "Failed to fetch sales orders" });
  }
};

exports.createSalesOrder = async (req, res) => {
  try {
    const { customerId, quotationId, deliveryDate, items, notes } = req.body;
    if (!customerId || !items?.length) return res.status(400).json({ msg: "Customer and items are required" });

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
        itemType: i.itemType,
        itemId: i.itemId,
        quantity: qty,
        dispatchedQty: 0,
        unitPrice: price,
        gstRate: gst,
        taxAmount,
        total: base + taxAmount
      };
    });

    const soNumber = await generateDocNumber("SO", SalesOrder, "soNumber");
    const so = await SalesOrder.create({
      soNumber,
      customerId,
      quotationId: quotationId || null,
      deliveryDate: deliveryDate || null,
      items: computedItems,
      subtotal,
      taxTotal,
      grandTotal: subtotal + taxTotal,
      notes,
      status: "Confirmed",
      createdBy: req.user.id
    });

    await logAudit({ userId: req.user.id, action: "CREATE_SO", module: "sales", entityType: "SalesOrder", entityId: so._id, documentNumber: soNumber });
    res.status(201).json(so);
  } catch (err) {
    res.status(500).json({ msg: err.message || "Failed to create sales order" });
  }
};

// ================= DELIVERY CHALLANS & DISPATCH =================
exports.getDeliveryChallans = async (req, res) => {
  try {
    const list = await DeliveryChallan.find()
      .populate("soId", "soNumber")
      .populate("customerId", "code name companyName")
      .populate("warehouseId", "code name")
      .populate("items.itemId", "itemCode name unit")
      .sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ msg: "Failed to fetch delivery challans" });
  }
};

exports.createDeliveryChallan = async (req, res) => {
  try {
    const { soId, warehouseId, vehicleNumber, items, notes } = req.body;
    if (!soId || !warehouseId || !items?.length) {
      return res.status(400).json({ msg: "Sales order, warehouse, and items are required" });
    }
    const so = await SalesOrder.findById(soId);
    if (!so) return res.status(404).json({ msg: "Sales order not found" });

    const challanNumber = await generateDocNumber("DC", DeliveryChallan, "challanNumber");
    const challan = await DeliveryChallan.create({
      challanNumber,
      soId,
      customerId: so.customerId,
      warehouseId,
      vehicleNumber: vehicleNumber || "",
      items,
      notes,
      status: "Pending"
    });
    res.status(201).json(challan);
  } catch (err) {
    res.status(500).json({ msg: err.message || "Failed to create delivery challan" });
  }
};

exports.dispatchChallan = async (req, res) => {
  try {
    const challan = await DeliveryChallan.findById(req.params.id);
    if (!challan) return res.status(404).json({ msg: "Delivery challan not found" });
    if (challan.status === "Dispatched") return res.status(400).json({ msg: "Already dispatched" });

    const so = await SalesOrder.findById(challan.soId);

    for (const item of challan.items) {
      await adjustStock({
        itemType: item.itemType,
        itemId: item.itemId,
        warehouseId: challan.warehouseId,
        batchNumber: item.batchNumber || "DEFAULT",
        quantityChange: -Number(item.quantity),
        transactionType: "SALES_DISPATCH",
        referenceDocType: "DeliveryChallan",
        referenceDocId: challan._id,
        referenceDocNumber: challan.challanNumber,
        notes: "Sales dispatch",
        performedBy: req.user.id
      });

      if (so) {
        const soItem = so.items.find(
          (s) => s.itemType === item.itemType && String(s.itemId) === String(item.itemId)
        );
        if (soItem) {
          soItem.dispatchedQty = (soItem.dispatchedQty || 0) + Number(item.quantity);
        }
      }
    }

    if (so) {
      const allDispatched = so.items.every((i) => i.dispatchedQty >= i.quantity);
      const anyDispatched = so.items.some((i) => i.dispatchedQty > 0);
      so.status = allDispatched ? "Dispatched" : anyDispatched ? "Partially_Dispatched" : so.status;
      await so.save();
    }

    challan.status = "Dispatched";
    challan.dispatchedBy = req.user.id;
    await challan.save();

    await logAudit({ userId: req.user.id, action: "DISPATCH_CHALLAN", module: "sales", entityType: "DeliveryChallan", entityId: challan._id, documentNumber: challan.challanNumber });
    res.json(challan);
  } catch (err) {
    res.status(400).json({ msg: err.message || "Dispatch failed" });
  }
};

// ================= SALES INVOICES =================
exports.getSalesInvoices = async (req, res) => {
  try {
    const list = await SalesInvoice.find()
      .populate("customerId", "code name companyName gstin")
      .populate("soId", "soNumber")
      .populate("challanId", "challanNumber")
      .populate("items.itemId", "itemCode name unit")
      .sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ msg: "Failed to fetch sales invoices" });
  }
};

exports.createSalesInvoice = async (req, res) => {
  try {
    const { customerId, soId, challanId, dueDate, items, isInterstate } = req.body;
    if (!customerId || !items?.length) return res.status(400).json({ msg: "Customer and items are required" });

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
        itemType: i.itemType,
        itemId: i.itemId,
        quantity: qty,
        unitPrice: price,
        gstRate: gst,
        taxAmount,
        total: base + taxAmount
      };
    });

    const grandTotal = subtotal + taxTotal;
    const invoiceNumber = await generateDocNumber("SINV", SalesInvoice, "invoiceNumber");

    const inv = await SalesInvoice.create({
      invoiceNumber,
      soId: soId || null,
      challanId: challanId || null,
      customerId,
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

    await Customer.findByIdAndUpdate(customerId, { $inc: { outstandingBalance: grandTotal } });
    await logAudit({ userId: req.user.id, action: "CREATE_SALES_INVOICE", module: "sales", entityType: "SalesInvoice", entityId: inv._id, documentNumber: invoiceNumber });
    res.status(201).json(inv);
  } catch (err) {
    res.status(500).json({ msg: err.message || "Failed to create sales invoice" });
  }
};

// ================= SALES RETURNS =================
exports.getSalesReturns = async (req, res) => {
  try {
    const list = await SalesReturn.find()
      .populate("customerId", "code name companyName")
      .populate("warehouseId", "code name")
      .populate("items.itemId", "itemCode name unit")
      .sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ msg: "Failed to fetch sales returns" });
  }
};

exports.createSalesReturn = async (req, res) => {
  try {
    const { invoiceId, customerId, warehouseId, items, notes } = req.body;
    if (!customerId || !warehouseId || !items?.length) {
      return res.status(400).json({ msg: "Customer, warehouse, and items are required" });
    }
    const totalAmount = items.reduce((s, i) => s + Number(i.quantity) * (Number(i.unitPrice) || 0), 0);
    const returnNumber = await generateDocNumber("SRT", SalesReturn, "returnNumber");
    const doc = await SalesReturn.create({
      returnNumber,
      invoiceId: invoiceId || null,
      customerId,
      warehouseId,
      items,
      totalAmount,
      inspectionStatus: "Pending",
      notes,
      createdBy: req.user.id
    });
    res.status(201).json(doc);
  } catch (err) {
    res.status(500).json({ msg: err.message || "Failed to create sales return" });
  }
};

exports.inspectSalesReturn = async (req, res) => {
  try {
    const { inspectionStatus } = req.body;
    if (!["Approved", "Rejected"].includes(inspectionStatus)) {
      return res.status(400).json({ msg: "Inspection status must be Approved or Rejected" });
    }
    const doc = await SalesReturn.findById(req.params.id);
    if (!doc) return res.status(404).json({ msg: "Sales return not found" });
    if (doc.inspectionStatus !== "Pending") {
      return res.status(400).json({ msg: "Sales return already inspected" });
    }

    if (inspectionStatus === "Approved") {
      for (const item of doc.items) {
        await adjustStock({
          itemType: item.itemType,
          itemId: item.itemId,
          warehouseId: doc.warehouseId,
          batchNumber: item.batchNumber || "DEFAULT",
          quantityChange: Number(item.quantity),
          unitCost: Number(item.unitPrice) || 0,
          transactionType: "SALES_RETURN",
          referenceDocType: "SalesReturn",
          referenceDocId: doc._id,
          referenceDocNumber: doc.returnNumber,
          notes: "Approved sales return after inspection",
          performedBy: req.user.id
        });
      }

      if (doc.totalAmount > 0) {
        const customer = await Customer.findById(doc.customerId);
        if (customer) {
          customer.outstandingBalance = Math.max(0, (customer.outstandingBalance || 0) - doc.totalAmount);
          await customer.save();
        }
      }
    }

    doc.inspectionStatus = inspectionStatus;
    doc.inspectedBy = req.user.id;
    doc.inspectedAt = new Date();
    await doc.save();

    await logAudit({ userId: req.user.id, action: `INSPECT_SALES_RETURN_${inspectionStatus.toUpperCase()}`, module: "sales", entityType: "SalesReturn", entityId: doc._id, documentNumber: doc.returnNumber });
    res.json(doc);
  } catch (err) {
    res.status(400).json({ msg: err.message || "Failed to inspect sales return" });
  }
};
