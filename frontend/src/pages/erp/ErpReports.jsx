import { useEffect, useState } from "react";
import Layout from "../../components/layout/Layout";
import API from "../../services/api";
import ErpDataTable from "../../components/erp/ErpDataTable";
import ErpWorkflowBar from "../../components/erp/ErpWorkflowBar";
import dayjs from "dayjs";

const fmt = (n) => `₹${Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

export default function ErpReports() {
  const [summary, setSummary] = useState(null);
  const [payrollInt, setPayrollInt] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      API.get("/erp/accounts/summary"),
      API.get("/erp/payroll-integration"),
      API.get("/erp/audit-logs").catch(() => ({ data: [] }))
    ])
      .then(([s, p, a]) => {
        setSummary(s.data);
        setPayrollInt(p.data);
        setAuditLogs(a.data || []);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <Layout>
        <div className="p-8 text-center text-gray-500">Loading ERP Reports...</div>
      </Layout>
    );
  }

  const pnl = summary?.profitAndLoss || {};

  return (
    <Layout>
      <ErpWorkflowBar />
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-slate-800">ERP Financial, Payroll & Audit Reports</h2>
        <p className="text-xs text-slate-500">Profit & Loss, GST summary, Cost-Center Payroll Expenses, and Audit Trail</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-5">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-800 mb-3">Profit & Loss Summary</h3>
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between py-1.5 border-b border-slate-100"><span className="text-slate-600">Sales Revenue (incl. GST)</span><span className="font-semibold text-emerald-600">{fmt(pnl.totalSalesRevenue)}</span></div>
            <div className="flex justify-between py-1.5 border-b border-slate-100"><span className="text-slate-600">Output GST Collected</span><span className="font-medium text-slate-800">{fmt(pnl.totalSalesTax)}</span></div>
            <div className="flex justify-between py-1.5 border-b border-slate-100"><span className="text-slate-600">Purchase Expenses (incl. GST)</span><span className="font-medium text-rose-600">{fmt(pnl.totalPurchaseExpenses)}</span></div>
            <div className="flex justify-between py-1.5 border-b border-slate-100"><span className="text-slate-600">Input GST on Purchases</span><span className="font-medium text-slate-800">{fmt(pnl.totalPurchaseTax)}</span></div>
            <div className="flex justify-between py-1.5 border-b border-slate-100"><span className="text-slate-600">Operating Expenses</span><span className="font-medium text-rose-600">{fmt(pnl.totalOperatingExpenses)}</span></div>
            <div className="flex justify-between py-1.5 border-b border-slate-100"><span className="text-slate-600">Payroll Expenses (Approved/Paid)</span><span className="font-medium text-rose-600">{fmt(pnl.totalPayrollExpenses)}</span></div>
            <div className="flex justify-between py-1.5 border-b border-slate-100"><span className="text-slate-600">Manufacturing Labour Cost</span><span className="font-medium text-slate-800">{fmt(pnl.totalManufacturingLabour)}</span></div>
            <div className="flex justify-between pt-2 text-sm font-bold">
              <span className="text-slate-800">{(pnl.netProfit || 0) >= 0 ? "Net Profit" : "Net Loss"}</span>
              <span className={(pnl.netProfit || 0) >= 0 ? "text-emerald-600" : "text-rose-600"}>{fmt(Math.abs(pnl.netProfit || 0))}</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-800 mb-3">Payroll Cost Center Integration</h3>
          <div className="space-y-2.5 text-sm">
            {(payrollInt?.costCenterSummary || []).length === 0 ? (
              <p className="text-gray-400">No approved/paid payroll records yet.</p>
            ) : (
              payrollInt.costCenterSummary.map((cc) => (
                <div key={cc.costCenter} className="flex justify-between py-2 border-b capitalize">
                  <span>{cc.costCenter} ({cc.count} payouts)</span>
                  <span className="font-semibold">{fmt(cc.totalSalary)}</span>
                </div>
              ))
            )}
            <div className="flex justify-between pt-2 text-sm font-semibold text-blue-700">
              <span>Allocated Production Order Labour</span>
              <span>{fmt(payrollInt?.totalManufacturingLabourCost)}</span>
            </div>
          </div>
        </div>
      </div>

      <h3 className="font-semibold text-gray-800 mb-3">System Audit Logs</h3>
      <ErpDataTable
        columns={[
          { key: "action", label: "Action" },
          { key: "module", label: "Module" },
          { key: "documentNumber", label: "Document #" },
          { key: "user", label: "User", render: (r) => r.userId?.name || "-" },
          { key: "timestamp", label: "Timestamp", render: (r) => dayjs(r.timestamp).format("DD MMM YYYY HH:mm") }
        ]}
        data={auditLogs}
        pageSize={8}
      />
    </Layout>
  );
}
