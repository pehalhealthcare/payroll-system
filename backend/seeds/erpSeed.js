require("dotenv").config();
const mongoose = require("mongoose");

const User = require("../models/User");
const Warehouse = require("../models/erp/Warehouse");
const RawMaterial = require("../models/erp/RawMaterial");
const FinishedGood = require("../models/erp/FinishedGood");
const Supplier = require("../models/erp/Supplier");
const Customer = require("../models/erp/Customer");
const BillOfMaterials = require("../models/erp/BillOfMaterials");
const PurchaseOrder = require("../models/erp/PurchaseOrder");
const GoodsReceivedNote = require("../models/erp/GoodsReceivedNote");
const PurchaseInvoice = require("../models/erp/PurchaseInvoice");
const ProductionOrder = require("../models/erp/ProductionOrder");
const MaterialIssue = require("../models/erp/MaterialIssue");
const ProductionCompletion = require("../models/erp/ProductionCompletion");
const SalesOrder = require("../models/erp/SalesOrder");
const DeliveryChallan = require("../models/erp/DeliveryChallan");
const SalesInvoice = require("../models/erp/SalesInvoice");
const Expense = require("../models/erp/Expense");
const PaymentTransaction = require("../models/erp/PaymentTransaction");

const { adjustStock } = require("../services/stockService");
const { generateDocNumber } = require("../utils/erpHelpers");

async function seedERP() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to MongoDB for ERP seeding...");

  const existingWh = await Warehouse.countDocuments();
  if (existingWh > 0) {
    console.log("ERP sample data already exists. Skipping seed.");
    await mongoose.disconnect();
    return;
  }

  const adminUser = await User.findOne({ role: { $in: ["super_admin", "admin"] } }) || await User.findOne();
  const userId = adminUser ? adminUser._id : null;

  // 1. Warehouses
  const whMain = await Warehouse.create({
    code: await generateDocNumber("WH", Warehouse, "code"),
    name: "Main Raw Material Store",
    location: "Pune Industrial Area",
    address: "Plot 14, MIDC Bhosari, Pune",
    managerId: userId
  });
  const whFg = await Warehouse.create({
    code: await generateDocNumber("WH", Warehouse, "code"),
    name: "Finished Goods Warehouse",
    location: "Pune Dispatch Hub",
    address: "Plot 22, MIDC Chakan, Pune",
    managerId: userId
  });

  // 2. Raw Materials + Opening Stock
  const rmSeed = [
    { name: "MS Steel Rod 12mm", category: "Metals", unit: "kg", purchasePrice: 68, sellingPrice: 82, opening: 500, minStockLevel: 100, batch: "STL-B1" },
    { name: "Aluminium Sheet 2mm", category: "Metals", unit: "kg", purchasePrice: 240, sellingPrice: 285, opening: 200, minStockLevel: 50, batch: "ALU-B1" },
    { name: "HDPE Plastic Granules", category: "Polymers", unit: "kg", purchasePrice: 115, sellingPrice: 138, opening: 350, minStockLevel: 80, batch: "HDPE-B1" },
    { name: "Industrial Epoxy Adhesive", category: "Chemicals", unit: "liter", purchasePrice: 320, sellingPrice: 390, opening: 40, minStockLevel: 50, batch: "CHM-B1" } // intentionally below minStockLevel for Low-Stock Alert demo
  ];

  const rawMaterials = [];
  for (const r of rmSeed) {
    const itemCode = await generateDocNumber("RM", RawMaterial, "itemCode");
    const sku = await generateDocNumber("SKU-RM", RawMaterial, "sku");
    const rm = await RawMaterial.create({
      itemCode,
      sku,
      name: r.name,
      category: r.category,
      unit: r.unit,
      purchasePrice: r.purchasePrice,
      sellingPrice: r.sellingPrice,
      openingStock: r.opening,
      currentStock: 0,
      minStockLevel: r.minStockLevel,
      defaultWarehouse: whMain._id,
      gstRate: 18
    });
    await adjustStock({
      itemType: "RawMaterial",
      itemId: rm._id,
      warehouseId: whMain._id,
      batchNumber: r.batch,
      quantityChange: r.opening,
      unitCost: r.purchasePrice,
      transactionType: "OPENING",
      referenceDocType: "RawMaterial",
      referenceDocId: rm._id,
      referenceDocNumber: rm.itemCode,
      notes: "Initial opening stock",
      performedBy: userId
    });
    rawMaterials.push(rm);
  }

  // 3. Suppliers
  const sup1 = await Supplier.create({
    code: await generateDocNumber("SUP", Supplier, "code"),
    companyName: "Bharat Metals Pvt Ltd",
    contactPerson: "Rajesh Sharma",
    phone: "9820011223",
    email: "sales@bharatmetals.in",
    gstin: "27AABCB1234F1Z5",
    address: "Navi Mumbai, Maharashtra",
    paymentTerms: "Net 30"
  });
  const sup2 = await Supplier.create({
    code: await generateDocNumber("SUP", Supplier, "code"),
    companyName: "Apex Polymers India",
    contactPerson: "Sneha Patel",
    phone: "9825044556",
    email: "orders@apexpolymers.in",
    gstin: "24AAACA5678M1Z2",
    address: "Ahmedabad, Gujarat",
    paymentTerms: "Net 15"
  });

  // 4. Customers
  const cust1 = await Customer.create({
    code: await generateDocNumber("CUST", Customer, "code"),
    name: "Metro Construction Co.",
    companyName: "Metro Infra & Construction Pvt Ltd",
    contactPerson: "Vikram Desai",
    phone: "9811122334",
    email: "procurement@metroinfra.in",
    gstin: "27AAACM9988K1Z8",
    address: "Andheri East, Mumbai",
    creditLimit: 500000
  });
  const cust2 = await Customer.create({
    code: await generateDocNumber("CUST", Customer, "code"),
    name: "Prime Hardware Traders",
    companyName: "Prime Hardware & Industrial Supplies",
    contactPerson: "Amit Kulkarni",
    phone: "9890077889",
    email: "prime@hardwaretraders.in",
    gstin: "27AAACP4455L1Z1",
    address: "Pimpri, Pune",
    creditLimit: 250000
  });

  // 5. Finished Goods
  const fg1 = await FinishedGood.create({
    itemCode: await generateDocNumber("FG", FinishedGood, "itemCode"),
    sku: await generateDocNumber("SKU-FG", FinishedGood, "sku"),
    name: "Heavy Duty Steel Bracket",
    category: "Fabricated Hardware",
    unit: "pcs",
    sellingPrice: 320,
    standardCost: 210,
    minStockLevel: 25,
    defaultWarehouse: whFg._id,
    gstRate: 18
  });
  const fg2 = await FinishedGood.create({
    itemCode: await generateDocNumber("FG", FinishedGood, "itemCode"),
    sku: await generateDocNumber("SKU-FG", FinishedGood, "sku"),
    name: "Aluminium Enclosure Box",
    category: "Industrial Enclosures",
    unit: "pcs",
    sellingPrice: 850,
    standardCost: 560,
    minStockLevel: 15,
    defaultWarehouse: whFg._id,
    gstRate: 18
  });

  // 6. BOMs
  const bom1 = await BillOfMaterials.create({
    bomCode: await generateDocNumber("BOM", BillOfMaterials, "bomCode"),
    finishedGoodId: fg1._id,
    outputQuantity: 1,
    rawMaterials: [
      { rawMaterialId: rawMaterials[0]._id, quantity: 2, wastagePercent: 5 }, // 2 kg Steel Rod
      { rawMaterialId: rawMaterials[3]._id, quantity: 0.1, wastagePercent: 0 }
    ],
    estimatedLabourCost: 40,
    estimatedOverheadCost: 20
  });
  await BillOfMaterials.create({
    bomCode: await generateDocNumber("BOM", BillOfMaterials, "bomCode"),
    finishedGoodId: fg2._id,
    outputQuantity: 1,
    rawMaterials: [
      { rawMaterialId: rawMaterials[1]._id, quantity: 1.5, wastagePercent: 3 },
      { rawMaterialId: rawMaterials[2]._id, quantity: 0.5, wastagePercent: 2 }
    ],
    estimatedLabourCost: 110,
    estimatedOverheadCost: 50
  });

  // 7. Purchase Flow: PO -> Approved GRN -> Purchase Invoice -> Partial Payment
  const poQty = 100;
  const poPrice = 68;
  const poSub = poQty * poPrice;
  const poTax = poSub * 0.18;
  const po = await PurchaseOrder.create({
    poNumber: await generateDocNumber("PO", PurchaseOrder, "poNumber"),
    supplierId: sup1._id,
    items: [{
      rawMaterialId: rawMaterials[0]._id,
      quantity: poQty,
      receivedQty: poQty,
      unitPrice: poPrice,
      gstRate: 18,
      taxAmount: poTax,
      total: poSub + poTax
    }],
    subtotal: poSub,
    taxTotal: poTax,
    grandTotal: poSub + poTax,
    status: "Completed",
    createdBy: userId
  });

  const grnNo = await generateDocNumber("GRN", GoodsReceivedNote, "grnNumber");
  const grn = await GoodsReceivedNote.create({
    grnNumber: grnNo,
    poId: po._id,
    supplierId: sup1._id,
    warehouseId: whMain._id,
    items: [{
      rawMaterialId: rawMaterials[0]._id,
      orderedQty: poQty,
      receivedQty: poQty,
      acceptedQty: poQty,
      rejectedQty: 0,
      batchNumber: "STL-B1",
      unitPrice: poPrice
    }],
    status: "Approved",
    inspectedBy: userId,
    approvedBy: userId,
    approvedAt: new Date()
  });

  await adjustStock({
    itemType: "RawMaterial",
    itemId: rawMaterials[0]._id,
    warehouseId: whMain._id,
    batchNumber: "STL-B1",
    quantityChange: poQty,
    unitCost: poPrice,
    transactionType: "PURCHASE_RECEIPT",
    referenceDocType: "GoodsReceivedNote",
    referenceDocId: grn._id,
    referenceDocNumber: grnNo,
    notes: "GRN Approved",
    performedBy: userId
  });

  const pinv = await PurchaseInvoice.create({
    invoiceNumber: await generateDocNumber("PINV", PurchaseInvoice, "invoiceNumber"),
    supplierInvoiceNo: "BM-2026-881",
    poId: po._id,
    grnId: grn._id,
    supplierId: sup1._id,
    items: [{ rawMaterialId: rawMaterials[0]._id, quantity: poQty, unitPrice: poPrice, gstRate: 18, taxAmount: poTax, total: poSub + poTax }],
    subtotal: poSub,
    cgst: poTax / 2,
    sgst: poTax / 2,
    igst: 0,
    grandTotal: poSub + poTax,
    paidAmount: 5000,
    balanceDue: poSub + poTax - 5000,
    status: "Partial",
    createdBy: userId
  });
  await Supplier.findByIdAndUpdate(sup1._id, { outstandingBalance: poSub + poTax - 5000 });
  await PaymentTransaction.create({
    voucherNumber: await generateDocNumber("VCH", PaymentTransaction, "voucherNumber"),
    type: "SUPPLIER_PAYMENT",
    partyType: "Supplier",
    partyId: sup1._id,
    referenceDocType: "PurchaseInvoice",
    referenceDocId: pinv._id,
    amount: 5000,
    paymentMode: "NEFT",
    transactionRef: "NEFT998811",
    notes: "Advance against PINV",
    recordedBy: userId
  });

  // 8. Manufacturing Flow: Production Order -> Material Issue -> Completion
  const prodOrder = await ProductionOrder.create({
    orderNumber: await generateDocNumber("PRD", ProductionOrder, "orderNumber"),
    finishedGoodId: fg1._id,
    bomId: bom1._id,
    targetQuantity: 50,
    completedQuantity: 50,
    wipQuantity: 0,
    sourceWarehouseId: whMain._id,
    targetWarehouseId: whFg._id,
    materialCost: 100 * 68,
    labourCost: 2000,
    overheadCost: 1000,
    totalProductionCost: 9800,
    unitCost: 196,
    status: "Completed",
    createdBy: userId
  });

  const misNo = await generateDocNumber("MIS", MaterialIssue, "issueNumber");
  await MaterialIssue.create({
    issueNumber: misNo,
    productionOrderId: prodOrder._id,
    warehouseId: whMain._id,
    items: [{ rawMaterialId: rawMaterials[0]._id, batchNumber: "STL-B1", issuedQty: 100, unitCost: 68 }],
    totalCost: 6800,
    issuedBy: userId
  });
  await adjustStock({
    itemType: "RawMaterial",
    itemId: rawMaterials[0]._id,
    warehouseId: whMain._id,
    batchNumber: "STL-B1",
    quantityChange: -100,
    unitCost: 68,
    transactionType: "PRODUCTION_ISSUE",
    referenceDocType: "MaterialIssue",
    referenceDocId: prodOrder._id,
    referenceDocNumber: misNo,
    notes: `Issued to ${prodOrder.orderNumber}`,
    performedBy: userId
  });

  const cmpNo = await generateDocNumber("CMP", ProductionCompletion, "completionNumber");
  await ProductionCompletion.create({
    completionNumber: cmpNo,
    productionOrderId: prodOrder._id,
    warehouseId: whFg._id,
    goodQuantity: 50,
    wastageQuantity: 2,
    scrapQuantity: 1,
    scrapNotes: "Edge trimmings",
    batchNumber: cmpNo,
    unitCost: 196,
    totalCost: 9800,
    completedBy: userId
  });
  await adjustStock({
    itemType: "FinishedGood",
    itemId: fg1._id,
    warehouseId: whFg._id,
    batchNumber: cmpNo,
    quantityChange: 50,
    unitCost: 196,
    transactionType: "PRODUCTION_RECEIPT",
    referenceDocType: "ProductionCompletion",
    referenceDocId: prodOrder._id,
    referenceDocNumber: cmpNo,
    notes: "Production completed",
    performedBy: userId
  });

  // Also add one In-Progress Production Order for Dashboard visibility
  await ProductionOrder.create({
    orderNumber: await generateDocNumber("PRD", ProductionOrder, "orderNumber"),
    finishedGoodId: fg2._id,
    bomId: bom1._id,
    targetQuantity: 20,
    completedQuantity: 0,
    wipQuantity: 20,
    sourceWarehouseId: whMain._id,
    targetWarehouseId: whFg._id,
    labourCost: 2200,
    overheadCost: 1000,
    status: "In_Progress",
    createdBy: userId
  });

  // 9. Sales Flow: Sales Order -> Delivery Challan Dispatch -> Sales Invoice
  const soQty = 20;
  const soPrice = 320;
  const soSub = soQty * soPrice;
  const soTax = soSub * 0.18;
  const so = await SalesOrder.create({
    soNumber: await generateDocNumber("SO", SalesOrder, "soNumber"),
    customerId: cust1._id,
    items: [{
      itemType: "FinishedGood",
      itemId: fg1._id,
      quantity: soQty,
      dispatchedQty: soQty,
      unitPrice: soPrice,
      gstRate: 18,
      taxAmount: soTax,
      total: soSub + soTax
    }],
    subtotal: soSub,
    taxTotal: soTax,
    grandTotal: soSub + soTax,
    status: "Dispatched",
    createdBy: userId
  });

  const dcNo = await generateDocNumber("DC", DeliveryChallan, "challanNumber");
  const dc = await DeliveryChallan.create({
    challanNumber: dcNo,
    soId: so._id,
    customerId: cust1._id,
    warehouseId: whFg._id,
    vehicleNumber: "MH-12-AB-4521",
    items: [{ itemType: "FinishedGood", itemId: fg1._id, batchNumber: cmpNo, quantity: soQty }],
    status: "Dispatched",
    dispatchedBy: userId
  });
  await adjustStock({
    itemType: "FinishedGood",
    itemId: fg1._id,
    warehouseId: whFg._id,
    batchNumber: cmpNo,
    quantityChange: -soQty,
    transactionType: "SALES_DISPATCH",
    referenceDocType: "DeliveryChallan",
    referenceDocId: dc._id,
    referenceDocNumber: dcNo,
    notes: "Dispatched to Metro Construction Co.",
    performedBy: userId
  });

  await SalesInvoice.create({
    invoiceNumber: await generateDocNumber("SINV", SalesInvoice, "invoiceNumber"),
    soId: so._id,
    challanId: dc._id,
    customerId: cust1._id,
    items: [{ itemType: "FinishedGood", itemId: fg1._id, quantity: soQty, unitPrice: soPrice, gstRate: 18, taxAmount: soTax, total: soSub + soTax }],
    subtotal: soSub,
    cgst: soTax / 2,
    sgst: soTax / 2,
    igst: 0,
    grandTotal: soSub + soTax,
    paidAmount: 0,
    balanceDue: soSub + soTax,
    status: "Unpaid",
    createdBy: userId
  });
  await Customer.findByIdAndUpdate(cust1._id, { outstandingBalance: soSub + soTax });

  // 10. Operating Expense
  await Expense.create({
    expenseNumber: await generateDocNumber("EXP", Expense, "expenseNumber"),
    category: "Utilities",
    description: "Factory Electricity & Power Bill",
    amount: 4500,
    paymentMode: "Bank",
    referenceNumber: "ELEC-NOV-2026",
    recordedBy: userId
  });

  console.log("ERP sample data seeded successfully!");
  await mongoose.disconnect();
}

seedERP().catch((err) => {
  console.error("ERP Seed Error:", err);
  process.exit(1);
});
