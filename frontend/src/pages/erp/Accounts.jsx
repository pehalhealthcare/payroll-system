import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Layout from "../../components/layout/Layout";
import API from "../../services/api";
import ErpDataTable from "../../components/erp/ErpDataTable";
import ErpWorkflowBar from "../../components/erp/ErpWorkflowBar";
import StatusBadge from "../../components/erp/StatusBadge";
import toast from "react-hot-toast";
import dayjs from "dayjs";

export default function Accounts() {
  const [searchParams] = useSearchParams();
  const typeParam = searchParams.get("type") || "SUPPLIER_PAYMENT";
  const partyParam = searchParams.get("partyId") || "";

  const [tab, setTab] = useState("transactions");
  const [transactions, setTransactions] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [payForm, setPayForm] = useState({ type: typeParam, partyId: partyParam, amount: "", paymentMode: "Bank", transactionRef: "", notes: "" });
  const [expForm, setExpForm] = useState({ category: "Utilities", description: "", amount: "", paymentMode: "Bank", referenceNumber: "" });

  const loadAll = async () => {
    try {
      const [t, e, s, c] = await Promise.all([
        API.get("/erp/accounts/transactions"),
        API.get("/erp/accounts/expenses"),
        API.get("/erp/suppliers"),
        API.get("/erp/customers")
      ]);
      setTransactions(t.data);
      setExpenses(e.data);
      setSuppliers(s.data);
      setCustomers(c.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const submitPayment = async (e) => {
    e.preventDefault();
    try {
      await API.post("/erp/accounts/transactions", {
        ...payForm,
        partyType: payForm.type === "SUPPLIER_PAYMENT" ? "Supplier" : "Customer",
        amount: Number(payForm.amount)
      });
      toast.success("Payment transaction recorded");
      setPayForm({ ...payForm, amount: "", transactionRef: "", notes: "" });
      loadAll();
    } catch (err) {
      toast.error(err?.response?.data?.msg || "Failed to record payment");
    }
  };

  const submitExpense = async (e) => {
    e.preventDefault();
    try {
      await API.post("/erp/accounts/expenses", { ...expForm, amount: Number(expForm.amount) });
      toast.success("Expense recorded");
      setExpForm({ category: "Utilities", description: "", amount: "", paymentMode: "Bank", referenceNumber: "" });
      loadAll();
    } catch (err) {
      toast.error(err?.response?.data?.msg || "Failed to record expense");
    }
  };

  return (
    <Layout>
      <ErpWorkflowBar />
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-slate-800">Accounts & Financial Management</h2>
        <p className="text-xs text-slate-500">Supplier payments, customer receipts, operating expenses & cash/bank ledger</p>
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        {[
          { id: "transactions", label: "Payments & Receipts" },
          { id: "expenses", label: "Operating Expenses" }
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-lg text-sm font-medium border ${
              tab === t.id ? "bg-gradient-to-r from-[#1d6ef5] to-[#0e57d5] text-white border-transparent shadow-sm" : "bg-white text-gray-700"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "transactions" && (
        <div className="space-y-6">
          <form onSubmit={submitPayment} className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <select value={payForm.type} onChange={(e) => setPayForm({ ...payForm, type: e.target.value, partyId: "" })} className="border rounded-lg px-3 py-2 text-sm">
              <option value="SUPPLIER_PAYMENT">Supplier Payment</option>
              <option value="CUSTOMER_RECEIPT">Customer Receipt</option>
            </select>
            <select value={payForm.partyId} onChange={(e) => setPayForm({ ...payForm, partyId: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required>
              <option value="">Select Party*</option>
              {(payForm.type === "SUPPLIER_PAYMENT" ? suppliers : customers).map((p) => (
                <option key={p._id} value={p._id}>{p.companyName || p.name} (Bal: ₹{p.outstandingBalance || 0})</option>
              ))}
            </select>
            <input type="number" min="0.01" step="any" placeholder="Amount*" value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
            <select value={payForm.paymentMode} onChange={(e) => setPayForm({ ...payForm, paymentMode: e.target.value })} className="border rounded-lg px-3 py-2 text-sm">
              <option value="Bank">Bank</option>
              <option value="Cash">Cash</option>
              <option value="UPI">UPI</option>
              <option value="NEFT">NEFT</option>
              <option value="Cheque">Cheque</option>
            </select>
            <input placeholder="Ref / UTR No." value={payForm.transactionRef} onChange={(e) => setPayForm({ ...payForm, transactionRef: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
            <button type="submit" className="bg-gradient-to-r from-[#1d6ef5] to-[#0e57d5] text-white hover:brightness-110 shadow-sm px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">Record Voucher</button>
          </form>

          <ErpDataTable
            columns={[
              { key: "voucherNumber", label: "Voucher #" },
              { key: "type", label: "Type", render: (r) => <StatusBadge status={r.type} /> },
              { key: "partyType", label: "Party" },
              { key: "amount", label: "Amount", render: (r) => `₹${Number(r.amount || 0).toLocaleString("en-IN")}` },
              { key: "paymentMode", label: "Mode" },
              { key: "date", label: "Date", render: (r) => dayjs(r.date).format("DD MMM YYYY") }
            ]}
            data={transactions}
            loading={loading}
          />
        </div>
      )}

      {tab === "expenses" && (
        <div className="space-y-6">
          <form onSubmit={submitExpense} className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <select value={expForm.category} onChange={(e) => setExpForm({ ...expForm, category: e.target.value })} className="border rounded-lg px-3 py-2 text-sm">
              <option value="Utilities">Utilities</option>
              <option value="Rent">Rent</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Transport">Transport</option>
              <option value="Production_Overhead">Production Overhead</option>
              <option value="Office">Office</option>
              <option value="Other">Other</option>
            </select>
            <input placeholder="Description*" value={expForm.description} onChange={(e) => setExpForm({ ...expForm, description: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
            <input type="number" min="0.01" step="any" placeholder="Amount*" value={expForm.amount} onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
            <select value={expForm.paymentMode} onChange={(e) => setExpForm({ ...expForm, paymentMode: e.target.value })} className="border rounded-lg px-3 py-2 text-sm">
              <option value="Bank">Bank</option>
              <option value="Cash">Cash</option>
              <option value="UPI">UPI</option>
            </select>
            <button type="submit" className="bg-gradient-to-r from-[#1d6ef5] to-[#0e57d5] text-white hover:brightness-110 shadow-sm px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">Add Expense</button>
          </form>

          <ErpDataTable
            columns={[
              { key: "expenseNumber", label: "Expense #" },
              { key: "category", label: "Category" },
              { key: "description", label: "Description" },
              { key: "amount", label: "Amount", render: (r) => `₹${Number(r.amount || 0).toLocaleString("en-IN")}` },
              { key: "paymentMode", label: "Mode" },
              { key: "date", label: "Date", render: (r) => dayjs(r.date).format("DD MMM YYYY") }
            ]}
            data={expenses}
            loading={loading}
          />
        </div>
      )}
    </Layout>
  );
}
