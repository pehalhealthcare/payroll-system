import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Layout from "../../components/layout/Layout";
import API from "../../services/api";
import ErpDataTable from "../../components/erp/ErpDataTable";
import ErpWorkflowBar from "../../components/erp/ErpWorkflowBar";
import toast from "react-hot-toast";

const INITIAL_FORM = {
  itemCode: "",
  sku: "",
  name: "",
  category: "",
  description: "",
  unit: "kg",
  purchasePrice: "",
  sellingPrice: "",
  openingStock: "",
  minStockLevel: "",
  defaultWarehouse: "",
  storageLocation: "",
  hsnCode: "",
  gstRate: "18"
};

export default function RawMaterials() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const whParam = searchParams.get("warehouseId") || "";

  const [items, setItems] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(Boolean(whParam));
  const [onlyLowStock, setOnlyLowStock] = useState(false);
  const [form, setForm] = useState({ ...INITIAL_FORM, defaultWarehouse: whParam });

  const load = async () => {
    try {
      const [rmRes, whRes] = await Promise.all([API.get("/erp/raw-materials"), API.get("/erp/warehouses")]);
      setItems(rmRes.data);
      setWarehouses(whRes.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.category) {
      return toast.error("Material Name and Category are required");
    }
    try {
      await API.post("/erp/raw-materials", form);
      toast.success("Raw material created");
      setForm(INITIAL_FORM);
      setShowForm(false);
      load();
    } catch (err) {
      toast.error(err?.response?.data?.msg || "Failed to create raw material");
    }
  };

  const displayed = onlyLowStock
    ? items.filter((i) => (i.currentStock || 0) <= (i.minStockLevel || 0))
    : items;

  const columns = [
    { key: "itemCode", label: "Code" },
    { key: "sku", label: "SKU" },
    { key: "name", label: "Material Name" },
    { key: "category", label: "Category" },
    { key: "unit", label: "Unit" },
    { key: "purchasePrice", label: "Purchase Price", render: (r) => `₹${r.purchasePrice || 0}` },
    { key: "sellingPrice", label: "Selling Price", render: (r) => `₹${r.sellingPrice || 0}` },
    {
      key: "currentStock",
      label: "Current Stock",
      render: (r) => {
        const low = (r.currentStock || 0) <= (r.minStockLevel || 0);
        return (
          <span className={`font-semibold ${low ? "text-red-600" : "text-gray-800"}`}>
            {r.currentStock || 0} {r.unit} {low ? "(Low)" : ""}
          </span>
        );
      }
    },
    { key: "minStockLevel", label: "Min Level" },
    {
      key: "defaultWarehouse",
      label: "Warehouse",
      accessor: (r) => r.defaultWarehouse?.name || "",
      render: (r) => r.defaultWarehouse?.name || "-"
    },
    {
      key: "next",
      label: "Continue Workflow",
      sortable: false,
      render: (r) => (
        <button
          type="button"
          onClick={() => navigate(`/erp/purchase-orders?rawMaterialId=${r._id}`)}
          className="px-2 py-1 rounded bg-[#eaf2ff] text-[#1261ed] hover:bg-[#1261ed] hover:text-white text-[11px] font-semibold transition"
        >
          Order (PO) →
        </button>
      )
    }
  ];

  return (
    <Layout>
      <ErpWorkflowBar />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-800">Raw Material Inventory</h2>
          <p className="text-xs text-slate-500">Configurable raw materials for trading and manufacturing</p>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-gray-700 bg-white px-3 py-2 rounded-lg border cursor-pointer">
            <input type="checkbox" checked={onlyLowStock} onChange={(e) => setOnlyLowStock(e.target.checked)} />
            Low Stock Only
          </label>
          <button
            onClick={() => setShowForm(!showForm)}
            className="bg-gradient-to-r from-[#1d6ef5] to-[#0e57d5] text-white hover:brightness-110 shadow-sm px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700"
          >
            {showForm ? "Close" : "+ Add Raw Material"}
          </button>
        </div>
      </div>

      {showForm && (
        <form onSubmit={submit} className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm mb-6 grid grid-cols-1 md:grid-cols-4 gap-4">
          <input placeholder="Item Code (auto if blank)" value={form.itemCode} onChange={(e) => setForm({ ...form, itemCode: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="SKU (auto if blank)" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="Material Name*" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="Category (e.g. Metals, Chemicals)*" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input placeholder="Unit (kg, ton, liter, pcs)" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input type="number" min="0" step="any" placeholder="Purchase Price" value={form.purchasePrice} onChange={(e) => setForm({ ...form, purchasePrice: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input type="number" min="0" step="any" placeholder="Selling Price" value={form.sellingPrice} onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input type="number" min="0" step="any" placeholder="Opening Stock" value={form.openingStock} onChange={(e) => setForm({ ...form, openingStock: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input type="number" min="0" step="any" placeholder="Min Stock Level" value={form.minStockLevel} onChange={(e) => setForm({ ...form, minStockLevel: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <select value={form.defaultWarehouse} onChange={(e) => setForm({ ...form, defaultWarehouse: e.target.value })} className="border rounded-lg px-3 py-2 text-sm">
            <option value="">Select Default Warehouse</option>
            {warehouses.map((w) => (
              <option key={w._id} value={w._id}>{w.code} - {w.name}</option>
            ))}
          </select>
          <input placeholder="Storage Location / Rack" value={form.storageLocation} onChange={(e) => setForm({ ...form, storageLocation: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <input type="number" min="0" max="100" step="any" placeholder="GST %" value={form.gstRate} onChange={(e) => setForm({ ...form, gstRate: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <div className="md:col-span-4 flex justify-end">
            <button type="submit" className="bg-green-600 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-green-700">
              Create Raw Material
            </button>
          </div>
        </form>
      )}

      <ErpDataTable columns={columns} data={displayed} loading={loading} searchPlaceholder="Search raw materials..." />
    </Layout>
  );
}
