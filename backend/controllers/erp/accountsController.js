const PaymentTransaction = require("../../models/erp/PaymentTransaction");
const Expense = require("../../models/erp/Expense");
const PurchaseInvoice = require("../../models/erp/PurchaseInvoice");
const SalesInvoice = require("../../models/erp/SalesInvoice");
const Supplier = require("../../models/erp/Supplier");
const Customer = require("../../models/erp/Customer");
const Payroll = require("../../models/Payroll");
const Employee = require("../../models/Employee");
const ProductionOrder = require("../../models/erp/ProductionOrder");
const AuditLog = require("../../models/AuditLog");
const { generateDocNumber, logAudit } = require("../../utils/erpHelpers");

// ================= PAYMENT TRANSACTIONS =================
exports.getTransactions = async (req, res) => {
  try {
    const list = await PaymentTransaction.find()
      .populate("recordedBy", "name role")
      .sort({ date: -1, createdAt: -1 })
      .limit(300);
    res.json(list);
  } catch (err) {
    res.status(500).json({ msg: "Failed to fetch transactions" });
  }
};

exports.recordPayment = async (req, res) => {
  try {
    const { type, partyType, partyId, referenceDocType, referenceDocId, amount, paymentMode, bankAccount, transactionRef, date, notes } = req.body;
    const amt = Number(amount);
    if (!type || !amt || amt <= 0) {
      return res.status(400).json({ msg: "Transaction type and positive amount are required" });
    }

    const voucherNumber = await generateDocNumber("VCH", PaymentTransaction, "voucherNumber");

    if (type === "SUPPLIER_PAYMENT" && partyId) {
      if (referenceDocId) {
        const inv = await PurchaseInvoice.findById(referenceDocId);
        if (inv) {
          inv.paidAmount = (inv.paidAmount || 0) + amt;
          inv.balanceDue = Math.max(0, inv.grandTotal - inv.paidAmount);
          inv.status = inv.balanceDue <= 0 ? "Paid" : "Partial";
          await inv.save();
        }
      }
      const supplier = await Supplier.findById(partyId);
      if (supplier) {
        supplier.outstandingBalance = Math.max(0, (supplier.outstandingBalance || 0) - amt);
        await supplier.save();
      }
    }

    if (type === "CUSTOMER_RECEIPT" && partyId) {
      if (referenceDocId) {
        const inv = await SalesInvoice.findById(referenceDocId);
        if (inv) {
          inv.paidAmount = (inv.paidAmount || 0) + amt;
          inv.balanceDue = Math.max(0, inv.grandTotal - inv.paidAmount);
          inv.status = inv.balanceDue <= 0 ? "Paid" : "Partial";
          await inv.save();
        }
      }
      const customer = await Customer.findById(partyId);
      if (customer) {
        customer.outstandingBalance = Math.max(0, (customer.outstandingBalance || 0) - amt);
        await customer.save();
      }
    }

    const txn = await PaymentTransaction.create({
      voucherNumber,
      type,
      partyType: partyType || "Other",
      partyId: partyId || null,
      referenceDocType: referenceDocType || "",
      referenceDocId: referenceDocId || null,
      amount: amt,
      paymentMode: paymentMode || "Bank",
      bankAccount: bankAccount || "",
      transactionRef: transactionRef || "",
      date: date || new Date(),
      notes: notes || "",
      recordedBy: req.user.id
    });

    await logAudit({ userId: req.user.id, action: type, module: "accounts", entityType: "PaymentTransaction", entityId: txn._id, documentNumber: voucherNumber, details: { amount: amt } });
    res.status(201).json(txn);
  } catch (err) {
    res.status(400).json({ msg: err.message || "Failed to record payment" });
  }
};

// ================= OPERATING EXPENSES =================
exports.getExpenses = async (req, res) => {
  try {
    const list = await Expense.find().populate("recordedBy", "name").sort({ date: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ msg: "Failed to fetch expenses" });
  }
};

exports.createExpense = async (req, res) => {
  try {
    const { category, description, amount, date, paymentMode, referenceNumber } = req.body;
    const amt = Number(amount);
    if (!description || !amt || amt <= 0) {
      return res.status(400).json({ msg: "Description and positive amount are required" });
    }
    const expenseNumber = await generateDocNumber("EXP", Expense, "expenseNumber");
    const exp = await Expense.create({
      expenseNumber,
      category: category || "Other",
      description,
      amount: amt,
      date: date || new Date(),
      paymentMode: paymentMode || "Bank",
      referenceNumber: referenceNumber || "",
      recordedBy: req.user.id
    });
    res.status(201).json(exp);
  } catch (err) {
    res.status(500).json({ msg: err.message || "Failed to create expense" });
  }
};

// ================= FINANCIAL REPORTS (P&L, PAYABLES/RECEIVABLES) =================
exports.getFinancialSummary = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const dateFilter = {};
    if (startDate || endDate) {
      dateFilter.$gte = startDate ? new Date(startDate) : new Date("2000-01-01");
      dateFilter.$lte = endDate ? new Date(endDate) : new Date();
    }

    const salesQuery = Object.keys(dateFilter).length ? { invoiceDate: dateFilter } : {};
    const purchaseQuery = Object.keys(dateFilter).length ? { invoiceDate: dateFilter } : {};
    const expenseQuery = Object.keys(dateFilter).length ? { date: dateFilter } : {};

    const [salesInvoices, purchaseInvoices, expenses, payrolls, suppliers, customers, prodOrders] = await Promise.all([
      SalesInvoice.find(salesQuery).lean(),
      PurchaseInvoice.find(purchaseQuery).lean(),
      Expense.find(expenseQuery).lean(),
      Payroll.find({ status: { $in: ["Admin_Approved", "Paid"] } }).lean(),
      Supplier.find().select("code companyName outstandingBalance").lean(),
      Customer.find().select("code name companyName outstandingBalance").lean(),
      ProductionOrder.find().select("materialCost labourCost overheadCost totalProductionCost").lean()
    ]);

    const totalSalesRevenue = salesInvoices.reduce((s, i) => s + (i.grandTotal || 0), 0);
    const totalSalesTax = salesInvoices.reduce((s, i) => s + (i.cgst || 0) + (i.sgst || 0) + (i.igst || 0), 0);
    const totalPurchaseExpenses = purchaseInvoices.reduce((s, p) => s + (p.grandTotal || 0), 0);
    const totalPurchaseTax = purchaseInvoices.reduce((s, p) => s + (p.cgst || 0) + (p.sgst || 0) + (p.igst || 0), 0);
    const totalOperatingExpenses = expenses.reduce((s, e) => s + (e.amount || 0), 0);
    const totalPayrollExpenses = payrolls.reduce((s, p) => s + (p.netSalary || 0), 0);
    const totalManufacturingOverhead = prodOrders.reduce((s, o) => s + (o.overheadCost || 0), 0);
    const totalManufacturingLabour = prodOrders.reduce((s, o) => s + (o.labourCost || 0), 0);

    const totalExpenses = totalPurchaseExpenses + totalOperatingExpenses + totalPayrollExpenses;
    const netProfit = totalSalesRevenue - totalExpenses;

    res.json({
      profitAndLoss: {
        totalSalesRevenue,
        totalSalesTax,
        totalPurchaseExpenses,
        totalPurchaseTax,
        totalOperatingExpenses,
        totalPayrollExpenses,
        totalManufacturingOverhead,
        totalManufacturingLabour,
        totalExpenses,
        netProfit
      },
      payables: suppliers.filter((s) => (s.outstandingBalance || 0) !== 0),
      receivables: customers.filter((c) => (c.outstandingBalance || 0) !== 0)
    });
  } catch (err) {
    res.status(500).json({ msg: "Failed to generate financial summary" });
  }
};

// ================= PAYROLL INTEGRATION & AUDIT LOGS =================
exports.getPayrollIntegration = async (req, res) => {
  try {
    const [employees, payrolls, prodOrders] = await Promise.all([
      Employee.find().populate("assignedWarehouse", "code name").lean(),
      Payroll.find({ status: { $in: ["Admin_Approved", "Paid"] } }).populate("employeeId", "name email").lean(),
      ProductionOrder.find().select("orderNumber labourCost assignedEmployees status").lean()
    ]);

    // Map userId -> employee
    const empByUserId = {};
    for (const e of employees) {
      if (e.userId) empByUserId[String(e.userId)] = e;
    }

    const byCostCenter = {};
    for (const p of payrolls) {
      const uid = p.employeeId?._id ? String(p.employeeId._id) : String(p.employeeId);
      const emp = empByUserId[uid];
      const cc = emp?.costCenter || "general";
      if (!byCostCenter[cc]) byCostCenter[cc] = { costCenter: cc, totalSalary: 0, count: 0 };
      byCostCenter[cc].totalSalary += p.netSalary || 0;
      byCostCenter[cc].count += 1;
    }

    const totalManufacturingLabourCost = prodOrders.reduce((s, o) => s + (o.labourCost || 0), 0);

    res.json({
      costCenterSummary: Object.values(byCostCenter),
      employees,
      totalManufacturingLabourCost,
      productionOrderLabour: prodOrders
    });
  } catch (err) {
    res.status(500).json({ msg: "Failed to load payroll integration data" });
  }
};

exports.getAuditLogs = async (req, res) => {
  try {
    const logs = await AuditLog.find()
      .populate("userId", "name email role")
      .sort({ timestamp: -1 })
      .limit(200);
    res.json(logs);
  } catch (err) {
    res.status(500).json({ msg: "Failed to fetch audit logs" });
  }
};
