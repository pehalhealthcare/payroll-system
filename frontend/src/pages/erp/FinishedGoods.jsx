import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "../../components/layout/Layout";
import API from "../../services/api";
import ErpDataTable from "../../components/erp/ErpDataTable";
import ErpWorkflowBar from "../../components/erp/ErpWorkflowBar";
import toast from "react-hot-toast";

export default function FinishedGoods() {
  const navigate = useNavigate();
  const [tab, setTab] = useState("products");
  const [products, setProducts] = useState([]);
  const [boms, setBoms] = useState([]);
  const [rawMaterials, setRawMaterials] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(true);

  const [fgForm, setFgForm] = useState({
    itemCode: "", sku: "", name: "", category: "", unit: "pcs", sellingPrice: "", minStockLevel: "", defaultWarehouse: "", gstRate: "18"
  });

  const [bomForm, setBomForm] = useState({
    bomCode: "", finishedGoodId: "", outputQuantity: "1", estimatedLabourCost: "0", estimatedOverheadCost: "0",
    rawMaterials: [{ rawMaterialId: "", quantity: "", wastagePercent: "0" }]
  });

  const loadAll = async () => {
    try {
      const [fg, b, rm, wh] = await Promise.all([
        API.get("/erp/manufacturing/finished-goods"),
        API.get("/erp/manufacturing/boms"),
        API.get("/erp/raw-materials"),
        API.get("/erp/warehouses")
      ]);
      setProducts(fg.data);
      setBoms(b.data);
      setRawMaterials(rm.data);
      setWarehouses(wh.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const createProduct = async (e) => {
    e.preventDefault();
    try {
      await API.post("/erp/manufacturing/finished-goods", fgForm);
      toast.success("Finished good created");
      setFgForm({ itemCode: "", sku: "", name: "", category: "", unit: "pcs", sellingPrice: "", minStockLevel: "", defaultWarehouse: "", gstRate: "18" });
      loadAll();
    } catch (err) {
      toast.error(err?.response?.data?.msg || "Failed to create product");
    }
  };

  const addBomRow = () => {
    setBomForm({ ...bomForm, rawMaterials: [...bomForm.rawMaterials, { rawMaterialId: "", quantity: "", wastagePercent: "0" }] });
  };

  const updateBomRow = (idx, field, val) => {
    const next = [...bomForm.rawMaterials];
    next[idx][field] = val;
    setBomForm({ ...bomForm, rawMaterials: next });
  };

  const createBOM = async (e) => {
    e.preventDefault();
    try {
      await API.post("/erp/manufacturing/boms", {
        ...bomForm,
        outputQuantity: Number(bomForm.outputQuantity),
        estimatedLabourCost: Number(bomForm.estimatedLabourCost),
        estimatedOverheadCost: Number(bomForm.estimatedOverheadCost),
        rawMaterials: bomForm.rawMaterials.map((r) => ({
          rawMaterialId: r.rawMaterialId,
          quantity: Number(r.quantity),
          wastagePercent: Number(r.wastagePercent) || 0
        }))
      });
      toast.success("BOM created");
      setBomForm({
        bomCode: "", finishedGoodId: "", outputQuantity: "1", estimatedLabourCost: "0", estimatedOverheadCost: "0",
        rawMaterials: [{ rawMaterialId: "", quantity: "", wastagePercent: "0" }]
      });
      loadAll();
    } catch (err) {
      toast.error(err?.response?.data?.msg || "Failed to create BOM");
    }
  };

  return (
    <Layout>
      <ErpWorkflowBar />
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-slate-800">Finished Goods & Bill of Materials</h2>
        <p className="text-xs text-slate-500">Define manufactured products and their raw material recipes (BOM)</p>
      </div>

      <div className="flex gap-2 mb-6">
        <button onClick={() => setTab("products")} className={`px-4 py-2 rounded-lg text-sm font-medium border ${tab === "products" ? "bg-gradient-to-r from-[#1d6ef5] to-[#0e57d5] text-white border-transparent shadow-sm" : "bg-white text-gray-700"}`}>
          Finished Goods Master
        </button>
        <button onClick={() => setTab("boms")} className={`px-4 py-2 rounded-lg text-sm font-medium border ${tab === "boms" ? "bg-gradient-to-r from-[#1d6ef5] to-[#0e57d5] text-white border-transparent shadow-sm" : "bg-white text-gray-700"}`}>
          Bill of Materials (BOM)
        </button>
      </div>

      {tab === "products" && (
        <div className="space-y-6">
          <form onSubmit={createProduct} className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-3">
            <input placeholder="Item Code (auto if blank)" value={fgForm.itemCode} onChange={(e) => setFgForm({ ...fgForm, itemCode: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
            <input placeholder="SKU (auto if blank)" value={fgForm.sku} onChange={(e) => setFgForm({ ...fgForm, sku: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
            <input placeholder="Product Name*" value={fgForm.name} onChange={(e) => setFgForm({ ...fgForm, name: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
            <input placeholder="Category*" value={fgForm.category} onChange={(e) => setFgForm({ ...fgForm, category: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
            <input placeholder="Unit (pcs, box, kg)" value={fgForm.unit} onChange={(e) => setFgForm({ ...fgForm, unit: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
            <input type="number" min="0" step="any" placeholder="Selling Price*" value={fgForm.sellingPrice} onChange={(e) => setFgForm({ ...fgForm, sellingPrice: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
            <input type="number" min="0" step="any" placeholder="Min Stock Level" value={fgForm.minStockLevel} onChange={(e) => setFgForm({ ...fgForm, minStockLevel: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
            <select value={fgForm.defaultWarehouse} onChange={(e) => setFgForm({ ...fgForm, defaultWarehouse: e.target.value })} className="border rounded-lg px-3 py-2 text-sm">
              <option value="">Default Warehouse</option>
              {warehouses.map((w) => <option key={w._id} value={w._id}>{w.code} - {w.name}</option>)}
            </select>
            <div className="md:col-span-4 flex justify-end">
              <button type="submit" className="bg-gradient-to-r from-[#1d6ef5] to-[#0e57d5] text-white hover:brightness-110 shadow-sm px-5 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">Save Finished Good</button>
            </div>
          </form>

          <ErpDataTable
            columns={[
              { key: "itemCode", label: "Code" },
              { key: "sku", label: "SKU" },
              { key: "name", label: "Product" },
              { key: "category", label: "Category" },
              { key: "sellingPrice", label: "Selling Price", render: (r) => `₹${r.sellingPrice || 0}` },
              { key: "standardCost", label: "Mfg Cost", render: (r) => `₹${r.standardCost || 0}` },
              { key: "currentStock", label: "Stock", render: (r) => `${r.currentStock || 0} ${r.unit}` },
              {
                key: "next",
                label: "Continue Workflow",
                sortable: false,
                render: (r) => (
                  <button
                    type="button"
                    onClick={() => navigate(`/erp/production?finishedGoodId=${r._id}`)}
                    className="px-2 py-1 rounded bg-[#eaf2ff] text-[#1261ed] hover:bg-[#1261ed] hover:text-white text-[11px] font-semibold transition"
                  >
                    Produce →
                  </button>
                )
              }
            ]}
            data={products}
            loading={loading}
          />
        </div>
      )}

      {tab === "boms" && (
        <div className="space-y-6">
          <form onSubmit={createBOM} className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              <input placeholder="BOM Code (auto if blank)" value={bomForm.bomCode} onChange={(e) => setBomForm({ ...bomForm, bomCode: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
              <select value={bomForm.finishedGoodId} onChange={(e) => setBomForm({ ...bomForm, finishedGoodId: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required>
                <option value="">Finished Good*</option>
                {products.map((p) => <option key={p._id} value={p._id}>{p.itemCode} - {p.name}</option>)}
              </select>
              <input type="number" min="1" step="any" placeholder="Output Qty" value={bomForm.outputQuantity} onChange={(e) => setBomForm({ ...bomForm, outputQuantity: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
              <input type="number" min="0" step="any" placeholder="Est. Labour Cost" value={bomForm.estimatedLabourCost} onChange={(e) => setBomForm({ ...bomForm, estimatedLabourCost: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
              <input type="number" min="0" step="any" placeholder="Est. Overhead Cost" value={bomForm.estimatedOverheadCost} onChange={(e) => setBomForm({ ...bomForm, estimatedOverheadCost: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700">Raw Material Ingredients</span>
                <button type="button" onClick={addBomRow} className="text-xs text-blue-600 font-medium hover:underline">+ Add Material Row</button>
              </div>
              {bomForm.rawMaterials.map((row, idx) => (
                <div key={idx} className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <select value={row.rawMaterialId} onChange={(e) => updateBomRow(idx, "rawMaterialId", e.target.value)} className="border rounded-lg px-3 py-2 text-sm" required>
                    <option value="">Select Raw Material*</option>
                    {rawMaterials.map((m) => <option key={m._id} value={m._id}>{m.itemCode} - {m.name} ({m.unit})</option>)}
                  </select>
                  <input type="number" min="0.01" step="any" placeholder="Required Qty*" value={row.quantity} onChange={(e) => updateBomRow(idx, "quantity", e.target.value)} className="border rounded-lg px-3 py-2 text-sm" required />
                  <input type="number" min="0" max="100" step="any" placeholder="Wastage %" value={row.wastagePercent} onChange={(e) => updateBomRow(idx, "wastagePercent", e.target.value)} className="border rounded-lg px-3 py-2 text-sm" />
                </div>
              ))}
            </div>

            <div className="flex justify-end">
              <button type="submit" className="bg-gradient-to-r from-[#1d6ef5] to-[#0e57d5] text-white hover:brightness-110 shadow-sm px-5 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">Save BOM</button>
            </div>
          </form>

          <ErpDataTable
            columns={[
              { key: "bomCode", label: "BOM Code" },
              { key: "product", label: "Finished Good", render: (r) => r.finishedGoodId?.name || "-" },
              { key: "outputQuantity", label: "Output Qty" },
              { key: "materials", label: "Ingredients", render: (r) => `${r.rawMaterials?.length || 0} materials` },
              { key: "estimatedLabourCost", label: "Est. Labour", render: (r) => `₹${r.estimatedLabourCost || 0}` }
            ]}
            data={boms}
            loading={loading}
          />
        </div>
      )}
    </Layout>
  );
}
