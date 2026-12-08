import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "../../components/layout/Layout";
import API from "../../services/api";
import ErpDataTable from "../../components/erp/ErpDataTable";
import ErpWorkflowBar from "../../components/erp/ErpWorkflowBar";
import toast from "react-hot-toast";

export default function Warehouses() {
  const navigate = useNavigate();
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ code: "", name: "", location: "", address: "" });

  const load = async () => {
    try {
      const res = await API.get("/erp/warehouses");
      setWarehouses(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name) return toast.error("Warehouse Name is required");
    try {
      await API.post("/erp/warehouses", form);
      toast.success("Warehouse created");
      setForm({ code: "", name: "", location: "", address: "" });
      setShowForm(false);
      load();
    } catch (err) {
      toast.error(err?.response?.data?.msg || "Error creating warehouse");
    }
  };

  const columns = [
    { key: "code", label: "Code" },
    { key: "name", label: "Warehouse Name" },
    { key: "location", label: "Location" },
    { key: "address", label: "Address" },
    {
      key: "isActive",
      label: "Status",
      render: (r) => (
        <span className={`px-2 py-0.5 rounded-full text-xs ${r.isActive ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-500"}`}>
          {r.isActive ? "Active" : "Inactive"}
        </span>
      )
    },
    {
      key: "next",
      label: "Continue Workflow",
      sortable: false,
      render: (r) => (
        <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => navigate(`/erp/raw-materials?warehouseId=${r._id}`)}
            className="px-2 py-1 rounded bg-[#eaf2ff] text-[#1261ed] hover:bg-[#1261ed] hover:text-white text-[11px] font-semibold transition"
          >
            + Material →
          </button>
          <button
            type="button"
            onClick={() => navigate(`/erp/stock-movements?warehouseId=${r._id}`)}
            className="px-2 py-1 rounded bg-[#ebfaf4] text-[#0b9b67] hover:bg-[#0b9b67] hover:text-white text-[11px] font-semibold transition"
          >
            Stock →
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
          <h2 className="text-lg font-semibold text-slate-800">Warehouse Master</h2>
          <p className="text-xs text-slate-500">Manage storage locations for raw materials and finished goods</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-gradient-to-r from-[#1d6ef5] to-[#0e57d5] text-white hover:brightness-110 shadow-sm px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700"
        >
          {showForm ? "Close" : "+ New Warehouse"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={submit} className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm mb-6 grid grid-cols-1 md:grid-cols-4 gap-4">
          <input
            placeholder="Code (auto if blank)"
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value })}
            className="border rounded-lg px-3 py-2 text-sm"
          />
          <input
            placeholder="Warehouse Name*"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="border rounded-lg px-3 py-2 text-sm"
          />
          <input
            placeholder="City / Location"
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
            className="border rounded-lg px-3 py-2 text-sm"
          />
          <div className="flex gap-2">
            <input
              placeholder="Address"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="border rounded-lg px-3 py-2 text-sm flex-1"
            />
            <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-green-700">
              Save
            </button>
          </div>
        </form>
      )}

      <ErpDataTable
        columns={columns}
        data={warehouses}
        loading={loading}
        searchPlaceholder="Search warehouses..."
        onRowClick={(r) => navigate(`/erp/stock-movements?warehouseId=${r._id}`)}
      />
    </Layout>
  );
}
