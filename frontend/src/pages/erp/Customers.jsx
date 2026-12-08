import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "../../components/layout/Layout";
import API from "../../services/api";
import ErpDataTable from "../../components/erp/ErpDataTable";
import ErpWorkflowBar from "../../components/erp/ErpWorkflowBar";
import toast from "react-hot-toast";

const INIT = { code: "", name: "", companyName: "", contactPerson: "", phone: "", email: "", gstin: "", address: "", creditLimit: "", openingBalance: "" };

export default function Customers() {
  const navigate = useNavigate();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(INIT);

  const load = async () => {
    try {
      const res = await API.get("/erp/customers");
      setList(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name) return toast.error("Customer name is required");
    try {
      await API.post("/erp/customers", form);
      toast.success("Customer added");
      setForm(INIT);
      setShowForm(false);
      load();
    } catch (err) {
      toast.error(err?.response?.data?.msg || "Failed to add customer");
    }
  };

  const columns = [
    { key: "code", label: "Code" },
    { key: "name", label: "Customer Name" },
    { key: "companyName", label: "Company" },
    { key: "phone", label: "Phone" },
    { key: "gstin", label: "GSTIN" },
    { key: "creditLimit", label: "Credit Limit", render: (r) => `₹${Number(r.creditLimit || 0).toLocaleString("en-IN")}` },
    {
      key: "outstandingBalance",
      label: "Outstanding Receivable",
      render: (r) => <span className="font-semibold text-blue-600">₹{Number(r.outstandingBalance || 0).toLocaleString("en-IN")}</span>
    },
    {
      key: "next",
      label: "Continue Workflow",
      sortable: false,
      render: (r) => (
        <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => navigate(`/erp/sales-orders?customerId=${r._id}`)}
            className="px-2 py-1 rounded bg-[#eaf2ff] text-[#1261ed] hover:bg-[#1261ed] hover:text-white text-[11px] font-semibold transition"
          >
            Create SO →
          </button>
          <button
            type="button"
            onClick={() => navigate(`/erp/accounts?type=CUSTOMER_RECEIPT&partyId=${r._id}`)}
            className="px-2 py-1 rounded bg-[#ebfaf4] text-[#0b9b67] hover:bg-[#0b9b67] hover:text-white text-[11px] font-semibold transition"
          >
            Receipt →
          </button>
        </div>
      )
    }
  ];

  return (
    <Layout>
      <ErpWorkflowBar />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-800">Customer Management</h2>
          <p className="text-xs text-slate-500">Manage B2B & retail customers, GSTIN, and receivables</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="bg-gradient-to-r from-[#1d6ef5] to-[#0e57d5] text-white hover:brightness-110 shadow-sm px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">
          {showForm ? "Close" : "+ Add Customer"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={submit} className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm mb-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <input placeholder="Customer Code (auto if blank)" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="Customer Name*" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
          <input placeholder="Company Name" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="GSTIN" value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input type="number" min="0" step="any" placeholder="Credit Limit" value={form.creditLimit} onChange={(e) => setForm({ ...form, creditLimit: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input type="number" min="0" step="any" placeholder="Opening Balance" value={form.openingBalance} onChange={(e) => setForm({ ...form, openingBalance: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <div className="md:col-span-3 flex justify-end">
            <button type="submit" className="bg-green-600 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-green-700">Save Customer</button>
          </div>
        </form>
      )}

      <ErpDataTable columns={columns} data={list} loading={loading} searchPlaceholder="Search customers..." />
    </Layout>
  );
}
