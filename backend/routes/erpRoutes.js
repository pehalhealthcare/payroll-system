const router = require("express").Router();
const auth = require("../middleware/auth");
const role = require("../middleware/role");

const dashCtrl = require("../controllers/erp/erpDashboardController");
const invCtrl = require("../controllers/erp/inventoryController");
const purCtrl = require("../controllers/erp/purchaseController");
const salesCtrl = require("../controllers/erp/salesController");
const mfgCtrl = require("../controllers/erp/manufacturingController");
const accCtrl = require("../controllers/erp/accountsController");

const ADMIN_ROLES = ["super_admin", "admin"];
const ALL_ERP_ROLES = [
  "super_admin",
  "admin",
  "purchase_manager",
  "sales_manager",
  "store_manager",
  "production_manager",
  "accountant",
  "hr",
  "manager"
];
const INV_ROLES = ["super_admin", "admin", "store_manager", "production_manager", "purchase_manager", "sales_manager"];
const INV_WRITE_ROLES = ["super_admin", "admin", "store_manager"];
const PUR_ROLES = ["super_admin", "admin", "purchase_manager", "store_manager", "accountant"];
const PUR_WRITE_ROLES = ["super_admin", "admin", "purchase_manager"];
const SALES_ROLES = ["super_admin", "admin", "sales_manager", "store_manager", "accountant"];
const SALES_WRITE_ROLES = ["super_admin", "admin", "sales_manager"];
const MFG_ROLES = ["super_admin", "admin", "production_manager", "store_manager"];
const MFG_WRITE_ROLES = ["super_admin", "admin", "production_manager"];
const ACC_ROLES = ["super_admin", "admin", "accountant", "hr"];
const ACC_WRITE_ROLES = ["super_admin", "admin", "accountant"];

// Dashboard
router.get("/dashboard", auth, role(ALL_ERP_ROLES), dashCtrl.getErpDashboard);

// Warehouses
router.get("/warehouses", auth, role(ALL_ERP_ROLES), invCtrl.getWarehouses);
router.post("/warehouses", auth, role([...ADMIN_ROLES, "store_manager"]), invCtrl.createWarehouse);
router.put("/warehouses/:id", auth, role([...ADMIN_ROLES, "store_manager"]), invCtrl.updateWarehouse);

// Raw Materials
router.get("/raw-materials", auth, role(ALL_ERP_ROLES), invCtrl.getRawMaterials);
router.post("/raw-materials", auth, role([...ADMIN_ROLES, "store_manager", "purchase_manager"]), invCtrl.createRawMaterial);
router.put("/raw-materials/:id", auth, role([...ADMIN_ROLES, "store_manager", "purchase_manager"]), invCtrl.updateRawMaterial);

// Inventory, Ledger, Transfers, Verification
router.get("/inventory/stock", auth, role(INV_ROLES), invCtrl.getInventoryStock);
router.get("/inventory/ledger", auth, role(INV_ROLES), invCtrl.getStockLedger);
router.post("/inventory/adjust", auth, role(INV_WRITE_ROLES), invCtrl.adjustStockManual);
router.get("/inventory/transfers", auth, role(INV_ROLES), invCtrl.getStockTransfers);
router.post("/inventory/transfers", auth, role(INV_WRITE_ROLES), invCtrl.createStockTransfer);
router.get("/inventory/verifications", auth, role(INV_ROLES), invCtrl.getStockVerifications);
router.post("/inventory/verifications", auth, role(INV_WRITE_ROLES), invCtrl.createStockVerification);
router.put("/inventory/verifications/:id/approve", auth, role([...ADMIN_ROLES, "store_manager"]), invCtrl.approveStockVerification);

// Suppliers & Purchases
router.get("/suppliers", auth, role(PUR_ROLES), purCtrl.getSuppliers);
router.post("/suppliers", auth, role(PUR_WRITE_ROLES), purCtrl.createSupplier);
router.put("/suppliers/:id", auth, role(PUR_WRITE_ROLES), purCtrl.updateSupplier);

router.get("/purchases/requisitions", auth, role([...PUR_ROLES, "production_manager"]), purCtrl.getRequisitions);
router.post("/purchases/requisitions", auth, role([...PUR_ROLES, "production_manager"]), purCtrl.createRequisition);
router.put("/purchases/requisitions/:id/status", auth, role(PUR_WRITE_ROLES), purCtrl.updateRequisitionStatus);

router.get("/purchases/quotations", auth, role(PUR_ROLES), purCtrl.getQuotations);
router.post("/purchases/quotations", auth, role(PUR_WRITE_ROLES), purCtrl.createQuotation);

router.get("/purchases/orders", auth, role(PUR_ROLES), purCtrl.getPurchaseOrders);
router.post("/purchases/orders", auth, role(PUR_WRITE_ROLES), purCtrl.createPurchaseOrder);

router.get("/purchases/grns", auth, role(PUR_ROLES), purCtrl.getGRNs);
router.post("/purchases/grns", auth, role([...PUR_WRITE_ROLES, "store_manager"]), purCtrl.createGRN);
router.put("/purchases/grns/:id/approve", auth, role([...ADMIN_ROLES, "store_manager", "purchase_manager"]), purCtrl.approveGRN);

router.get("/purchases/invoices", auth, role(PUR_ROLES), purCtrl.getPurchaseInvoices);
router.post("/purchases/invoices", auth, role([...PUR_WRITE_ROLES, "accountant"]), purCtrl.createPurchaseInvoice);

router.get("/purchases/returns", auth, role(PUR_ROLES), purCtrl.getPurchaseReturns);
router.post("/purchases/returns", auth, role([...PUR_WRITE_ROLES, "store_manager"]), purCtrl.createPurchaseReturn);
router.put("/purchases/returns/:id/approve", auth, role([...ADMIN_ROLES, "purchase_manager", "store_manager"]), purCtrl.approvePurchaseReturn);

// Customers & Sales
router.get("/customers", auth, role(SALES_ROLES), salesCtrl.getCustomers);
router.post("/customers", auth, role(SALES_WRITE_ROLES), salesCtrl.createCustomer);
router.put("/customers/:id", auth, role(SALES_WRITE_ROLES), salesCtrl.updateCustomer);

router.get("/sales/quotations", auth, role(SALES_ROLES), salesCtrl.getSalesQuotations);
router.post("/sales/quotations", auth, role(SALES_WRITE_ROLES), salesCtrl.createSalesQuotation);

router.get("/sales/orders", auth, role(SALES_ROLES), salesCtrl.getSalesOrders);
router.post("/sales/orders", auth, role(SALES_WRITE_ROLES), salesCtrl.createSalesOrder);

router.get("/sales/challans", auth, role(SALES_ROLES), salesCtrl.getDeliveryChallans);
router.post("/sales/challans", auth, role([...SALES_WRITE_ROLES, "store_manager"]), salesCtrl.createDeliveryChallan);
router.put("/sales/challans/:id/dispatch", auth, role([...ADMIN_ROLES, "store_manager", "sales_manager"]), salesCtrl.dispatchChallan);

router.get("/sales/invoices", auth, role(SALES_ROLES), salesCtrl.getSalesInvoices);
router.post("/sales/invoices", auth, role([...SALES_WRITE_ROLES, "accountant"]), salesCtrl.createSalesInvoice);

router.get("/sales/returns", auth, role(SALES_ROLES), salesCtrl.getSalesReturns);
router.post("/sales/returns", auth, role([...SALES_WRITE_ROLES, "store_manager"]), salesCtrl.createSalesReturn);
router.put("/sales/returns/:id/inspect", auth, role([...ADMIN_ROLES, "store_manager", "sales_manager"]), salesCtrl.inspectSalesReturn);

// Manufacturing & Production
router.get("/manufacturing/finished-goods", auth, role(ALL_ERP_ROLES), mfgCtrl.getFinishedGoods);
router.post("/manufacturing/finished-goods", auth, role([...ADMIN_ROLES, "production_manager"]), mfgCtrl.createFinishedGood);
router.put("/manufacturing/finished-goods/:id", auth, role([...ADMIN_ROLES, "production_manager"]), mfgCtrl.updateFinishedGood);

router.get("/manufacturing/boms", auth, role(MFG_ROLES), mfgCtrl.getBOMs);
router.post("/manufacturing/boms", auth, role(MFG_WRITE_ROLES), mfgCtrl.createBOM);

router.get("/manufacturing/orders", auth, role(MFG_ROLES), mfgCtrl.getProductionOrders);
router.post("/manufacturing/orders", auth, role(MFG_WRITE_ROLES), mfgCtrl.createProductionOrder);

router.get("/manufacturing/material-issues", auth, role(MFG_ROLES), mfgCtrl.getMaterialIssues);
router.post("/manufacturing/material-issues", auth, role([...MFG_WRITE_ROLES, "store_manager"]), mfgCtrl.issueMaterialForProduction);

router.get("/manufacturing/completions", auth, role(MFG_ROLES), mfgCtrl.getProductionCompletions);
router.post("/manufacturing/completions", auth, role(MFG_WRITE_ROLES), mfgCtrl.completeProduction);

// Accounts, Finance, Payroll Integration & Audit Logs
router.get("/accounts/transactions", auth, role(ACC_ROLES), accCtrl.getTransactions);
router.post("/accounts/transactions", auth, role(ACC_WRITE_ROLES), accCtrl.recordPayment);

router.get("/accounts/expenses", auth, role(ACC_ROLES), accCtrl.getExpenses);
router.post("/accounts/expenses", auth, role(ACC_WRITE_ROLES), accCtrl.createExpense);

router.get("/accounts/summary", auth, role(ACC_ROLES), accCtrl.getFinancialSummary);
router.get("/payroll-integration", auth, role([...ACC_ROLES, "production_manager"]), accCtrl.getPayrollIntegration);
router.get("/audit-logs", auth, role([...ADMIN_ROLES, "accountant"]), accCtrl.getAuditLogs);

module.exports = router;
