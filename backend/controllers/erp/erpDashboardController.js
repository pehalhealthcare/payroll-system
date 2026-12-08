const RawMaterial = require("../../models/erp/RawMaterial");
const FinishedGood = require("../../models/erp/FinishedGood");
const PurchaseOrder = require("../../models/erp/PurchaseOrder");
const PurchaseInvoice = require("../../models/erp/PurchaseInvoice");
const SalesOrder = require("../../models/erp/SalesOrder");
const SalesInvoice = require("../../models/erp/SalesInvoice");
const ProductionOrder = require("../../models/erp/ProductionOrder");
const Supplier = require("../../models/erp/Supplier");
const Customer = require("../../models/erp/Customer");
const Expense = require("../../models/erp/Expense");
const Payroll = require("../../models/Payroll");
const Employee = require("../../models/Employee");
const Warehouse = require("../../models/erp/Warehouse");

exports.getErpDashboard = async (req, res) => {
  try {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();

    const [
      rawMaterials,
      finishedGoods,
      pendingPOs,
      pendingSOs,
      productionInProgress,
      totalSuppliers,
      totalCustomers,
      totalWarehouses,
      purchaseInvoices,
      salesInvoices,
      monthlySalesInvoices,
      monthlyPurchaseInvoices,
      monthlyExpenses,
      allPayrolls,
      monthlyPayrolls,
      employees
    ] = await Promise.all([
      RawMaterial.find({ isActive: true }).lean(),
      FinishedGood.find({ isActive: true }).lean(),
      PurchaseOrder.countDocuments({ status: { $in: ["Issued", "Partially_Received"] } }),
      SalesOrder.countDocuments({ status: { $in: ["Confirmed", "Partially_Dispatched"] } }),
      ProductionOrder.countDocuments({ status: { $in: ["Planned", "Material_Issued", "In_Progress"] } }),
      Supplier.countDocuments({ isActive: true }),
      Customer.countDocuments({ isActive: true }),
      Warehouse.countDocuments({ isActive: true }),
      PurchaseInvoice.find().select("grandTotal balanceDue").lean(),
      SalesInvoice.find().select("grandTotal balanceDue").lean(),
      SalesInvoice.find({ invoiceDate: { $gte: monthStart } }).select("grandTotal").lean(),
      PurchaseInvoice.find({ invoiceDate: { $gte: monthStart } }).select("grandTotal").lean(),
      Expense.find({ date: { $gte: monthStart } }).select("amount").lean(),
      Payroll.find({ status: { $in: ["Admin_Approved", "Paid"] } }).select("netSalary").lean(),
      Payroll.find({ month: currentMonth, year: currentYear, status: { $in: ["Admin_Approved", "Paid"] } }).select("netSalary").lean(),
      Employee.find().select("costCenter").lean()
    ]);

    const rawMaterialStockQty = rawMaterials.reduce((s, r) => s + (r.currentStock || 0), 0);
    const rawMaterialStockValue = rawMaterials.reduce((s, r) => s + (r.currentStock || 0) * (r.purchasePrice || 0), 0);
    const finishedGoodsStockQty = finishedGoods.reduce((s, f) => s + (f.currentStock || 0), 0);
    const finishedGoodsStockValue = finishedGoods.reduce((s, f) => s + (f.currentStock || 0) * (f.standardCost || f.sellingPrice || 0), 0);

    const lowStockRawMaterials = rawMaterials
      .filter((r) => (r.currentStock || 0) <= (r.minStockLevel || 0))
      .map((r) => ({ _id: r._id, type: "RawMaterial", itemCode: r.itemCode, name: r.name, currentStock: r.currentStock, minStockLevel: r.minStockLevel, unit: r.unit }));

    const lowStockFinishedGoods = finishedGoods
      .filter((f) => (f.currentStock || 0) <= (f.minStockLevel || 0))
      .map((f) => ({ _id: f._id, type: "FinishedGood", itemCode: f.itemCode, name: f.name, currentStock: f.currentStock, minStockLevel: f.minStockLevel, unit: f.unit }));

    const totalPurchaseValue = purchaseInvoices.reduce((s, p) => s + (p.grandTotal || 0), 0);
    const totalSalesValue = salesInvoices.reduce((s, i) => s + (i.grandTotal || 0), 0);
    const totalPayables = purchaseInvoices.reduce((s, p) => s + (p.balanceDue || 0), 0);
    const totalReceivables = salesInvoices.reduce((s, i) => s + (i.balanceDue || 0), 0);

    const monthlyRevenue = monthlySalesInvoices.reduce((s, i) => s + (i.grandTotal || 0), 0);
    const monthlyPurchaseCost = monthlyPurchaseInvoices.reduce((s, p) => s + (p.grandTotal || 0), 0);
    const monthlyOperatingExpenses = monthlyExpenses.reduce((s, e) => s + (e.amount || 0), 0);
    const monthlyPayrollExpense = monthlyPayrolls.reduce((s, p) => s + (p.netSalary || 0), 0);
    const totalPayrollExpense = allPayrolls.reduce((s, p) => s + (p.netSalary || 0), 0);

    const totalMonthlyExpenses = monthlyPurchaseCost + monthlyOperatingExpenses + monthlyPayrollExpense;
    const monthlyNetProfit = monthlyRevenue - totalMonthlyExpenses;

    res.json({
      inventory: {
        rawMaterialCount: rawMaterials.length,
        rawMaterialStockQty,
        rawMaterialStockValue,
        finishedGoodsCount: finishedGoods.length,
        finishedGoodsStockQty,
        finishedGoodsStockValue
      },
      operations: {
        pendingPOs,
        pendingSOs,
        productionInProgress,
        totalSuppliers,
        totalCustomers,
        totalWarehouses,
        totalEmployees: employees.length
      },
      financials: {
        totalPurchaseValue,
        totalSalesValue,
        totalPayables,
        totalReceivables,
        monthlyRevenue,
        monthlyPurchaseCost,
        monthlyOperatingExpenses,
        monthlyPayrollExpense,
        totalPayrollExpense,
        totalMonthlyExpenses,
        monthlyNetProfit
      },
      lowStockAlerts: [...lowStockRawMaterials, ...lowStockFinishedGoods]
    });
  } catch (err) {
    console.error("ERP Dashboard error:", err);
    res.status(500).json({ msg: "Failed to load ERP dashboard" });
  }
};
