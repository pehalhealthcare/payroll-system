import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Layout from "../../components/layout/Layout";
import API from "../../services/api";
import ErpDataTable from "../../components/erp/ErpDataTable";
import ErpWorkflowBar from "../../components/erp/ErpWorkflowBar";
import StatusBadge from "../../components/erp/StatusBadge";
import toast from "react-hot-toast";

export default function ProductionOrders() {
  const [searchParams] = useSearchParams();
  const fgParam = searchParams.get("finishedGoodId") || "";

  const [tab, setTab] = useState("orders");
  const [orders, setOrders] = useState([]);
  const [issues, setIssues] = useState([]);
  const [completions, setCompletions] = useState([]);
  const [products, setProducts] = useState([]);
  const [boms, setBoms] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [stocks, setStocks] = useState([]);
  const [loading, setLoading] = useState(true);

  const [poForm, setPoForm] = useState({
    finishedGoodId: fgParam, bomId: "", targetQuantity: "", sourceWarehouseId: "", targetWarehouseId: "", employeeId: "", hoursWorked: "8", overheadCost: "0"
  });
  const [issueForm, setIssueForm] = useState({ productionOrderId: "", batchNumber: "DEFAULT" });
  const [compForm, setCompForm] = useState({ productionOrderId: "", goodQuantity: "", wastageQuantity: "0", scrapQuantity: "0", scrapNotes: "" });

  const loadAll = async () => {
    try {
      const [o, iss, cmp, fg, b, wh, payInt, st] = await Promise.all([
        API.get("/erp/manufacturing/orders"),
        API.get("/erp/manufacturing/material-issues"),
        API.get("/erp/manufacturing/completions"),
        API.get("/erp/manufacturing/finished-goods"),
        API.get("/erp/manufacturing/boms"),
        API.get("/erp/warehouses"),
        API.get("/erp/payroll-integration"),
        API.get("/erp/inventory/stock")
      ]);
      setOrders(o.data);
      setIssues(iss.data);
      setCompletions(cmp.data);
      setProducts(fg.data);
      setBoms(b.data);
      setWarehouses(wh.data);
      setEmployees(payInt.data.employees || []);
      setStocks(st.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const createOrder = async (e) => {
    e.preventDefault();
    try {
      await API.post("/erp/manufacturing/orders", {
        finishedGoodId: poForm.finishedGoodId,
        bomId: poForm.bomId,
        targetQuantity: Number(poForm.targetQuantity),
        sourceWarehouseId: poForm.sourceWarehouseId,
        targetWarehouseId: poForm.targetWarehouseId,
        overheadCost: Number(poForm.overheadCost) || 0,
        assignedEmployees: poForm.employeeId ? [{ employeeId: poForm.employeeId, hoursWorked: Number(poForm.hoursWorked) || 8 }] : []
      });
      toast.success("Production Order created");
      setPoForm({ finishedGoodId: "", bomId: "", targetQuantity: "", sourceWarehouseId: "", targetWarehouseId: "", employeeId: "", hoursWorked: "8", overheadCost: "0" });
      loadAll();
    } catch (err) {
      toast.error(err?.response?.data?.msg || "Failed to create production order");
    }
  };

  const issueMaterials = async (e) => {
    e.preventDefault();
    const order = orders.find((o) => o._id === issueForm.productionOrderId);
    if (!order) return toast.error("Select a production order");
    const bom = boms.find((b) => b._id === (order.bomId?._id || order.bomId));
    if (!bom || !bom.rawMaterials?.length) return toast.error("BOM has no raw materials");

    const whId = order.sourceWarehouseId?._id || order.sourceWarehouseId;
    const scale = order.targetQuantity / (bom.outputQuantity || 1);
    const items = bom.rawMaterials.map((rm) => {
      const rmId = rm.rawMaterialId._id || rm.rawMaterialId;
      const needed = Math.round(rm.quantity * scale * (1 + (rm.wastagePercent || 0) / 100) * 100) / 100;
      const exactBatch = stocks.find(
        (s) => s.warehouseId?._id === whId && (s.itemId?._id || s.itemId) === rmId && s.batchNumber === issueForm.batchNumber && s.quantity >= needed
      );
      const anyBatch = stocks.find(
        (s) => s.warehouseId?._id === whId && (s.itemId?._id || s.itemId) === rmId && s.quantity >= needed
      );
      return {
        rawMaterialId: rmId,
        batchNumber: (exactBatch ? exactBatch.batchNumber : anyBatch?.batchNumber) || issueForm.batchNumber || "DEFAULT",
        issuedQty: needed
      };
    });

    try {
      await API.post("/erp/manufacturing/material-issues", {
        productionOrderId: order._id,
        warehouseId: order.sourceWarehouseId?._id || order.sourceWarehouseId,
        items
      });
      toast.success("Raw materials issued to production & stock deducted");
      loadAll();
    } catch (err) {
      toast.error(err?.response?.data?.msg || "Material issue failed");
    }
  };

  const completeProduction = async (e) => {
    e.preventDefault();
    try {
      await API.post("/erp/manufacturing/completions", {
        productionOrderId: compForm.productionOrderId,
        goodQuantity: Number(compForm.goodQuantity),
        wastageQuantity: Number(compForm.wastageQuantity) || 0,
        scrapQuantity: Number(compForm.scrapQuantity) || 0,
        scrapNotes: compForm.scrapNotes
      });
      toast.success("Production completed & finished goods added to stock");
      setCompForm({ productionOrderId: "", goodQuantity: "", wastageQuantity: "0", scrapQuantity: "0", scrapNotes: "" });
      loadAll();
    } catch (err) {
      toast.error(err?.response?.data?.msg || "Completion failed");
    }
  };

  return (
    <Layout>
      <ErpWorkflowBar />
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-slate-800">Manufacturing & Production</h2>
        <p className="text-xs text-slate-500">Plan production, issue raw materials, track WIP, wastage, scrap & unit cost</p>
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        {[
          { id: "orders", label: "Production Orders" },
          { id: "issue", label: "Material Issue" },
          { id: "complete", label: "Completion & Wastage" }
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

      {tab === "orders" && (
        <div className="space-y-6">
          <form onSubmit={createOrder} className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-3">
            <select value={poForm.finishedGoodId} onChange={(e) => setPoForm({ ...poForm, finishedGoodId: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required>
              <option value="">Finished Good*</option>
              {products.map((p) => <option key={p._id} value={p._id}>{p.itemCode} - {p.name}</option>)}
            </select>
            <select value={poForm.bomId} onChange={(e) => setPoForm({ ...poForm, bomId: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required>
              <option value="">Select BOM*</option>
              {boms.map((b) => <option key={b._id} value={b._id}>{b.bomCode} ({b.finishedGoodId?.name})</option>)}
            </select>
            <input type="number" min="1" step="any" placeholder="Target Qty*" value={poForm.targetQuantity} onChange={(e) => setPoForm({ ...poForm, targetQuantity: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
            <select value={poForm.sourceWarehouseId} onChange={(e) => setPoForm({ ...poForm, sourceWarehouseId: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required>
              <option value="">Raw Material Warehouse*</option>
              {warehouses.map((w) => <option key={w._id} value={w._id}>{w.code} - {w.name}</option>)}
            </select>
            <select value={poForm.targetWarehouseId} onChange={(e) => setPoForm({ ...poForm, targetWarehouseId: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required>
              <option value="">Finished Goods Warehouse*</option>
              {warehouses.map((w) => <option key={w._id} value={w._id}>{w.code} - {w.name}</option>)}
            </select>
            <select value={poForm.employeeId} onChange={(e) => setPoForm({ ...poForm, employeeId: e.target.value })} className="border rounded-lg px-3 py-2 text-sm">
              <option value="">Assign Employee (Optional)</option>
              {employees.map((emp) => <option key={emp._id} value={emp._id}>{emp.name} ({emp.department})</option>)}
            </select>
            <input type="number" min="0" step="any" placeholder="Est. Hours" value={poForm.hoursWorked} onChange={(e) => setPoForm({ ...poForm, hoursWorked: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
            <button type="submit" className="bg-gradient-to-r from-[#1d6ef5] to-[#0e57d5] text-white hover:brightness-110 shadow-sm px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">Create Production Order</button>
          </form>

          <ErpDataTable
            columns={[
              { key: "orderNumber", label: "Order #" },
              { key: "product", label: "Product", render: (r) => r.finishedGoodId?.name || "-" },
              { key: "targetQuantity", label: "Target" },
              { key: "completedQuantity", label: "Completed" },
              { key: "wipQuantity", label: "WIP" },
              { key: "totalProductionCost", label: "Total Cost", render: (r) => `₹${Number(r.totalProductionCost || 0).toLocaleString("en-IN")}` },
              { key: "unitCost", label: "Unit Cost", render: (r) => `₹${r.unitCost || 0}` },
              { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> }
            ]}
            data={orders}
            loading={loading}
          />
        </div>
      )}

      {tab === "issue" && (
        <div className="space-y-6">
          <form onSubmit={issueMaterials} className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-3">
            <select value={issueForm.productionOrderId} onChange={(e) => setIssueForm({ ...issueForm, productionOrderId: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required>
              <option value="">Select Production Order*</option>
              {orders.filter((o) => o.status !== "Completed" && o.status !== "Cancelled").map((o) => (
                <option key={o._id} value={o._id}>{o.orderNumber} - {o.finishedGoodId?.name} (Qty: {o.targetQuantity})</option>
              ))}
            </select>
            <input placeholder="Raw Material Batch" value={issueForm.batchNumber} onChange={(e) => setIssueForm({ ...issueForm, batchNumber: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
            <button type="submit" className="bg-amber-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-amber-700">Issue BOM Materials</button>
          </form>

          <ErpDataTable
            columns={[
              { key: "issueNumber", label: "Issue #" },
              { key: "order", label: "Production Order", render: (r) => r.productionOrderId?.orderNumber || "-" },
              { key: "warehouse", label: "Warehouse", render: (r) => r.warehouseId?.name || "-" },
              { key: "totalCost", label: "Material Cost", render: (r) => `₹${Number(r.totalCost || 0).toLocaleString("en-IN")}` },
              { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> }
            ]}
            data={issues}
            loading={loading}
          />
        </div>
      )}

      {tab === "complete" && (
        <div className="space-y-6">
          <form onSubmit={completeProduction} className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <select value={compForm.productionOrderId} onChange={(e) => setCompForm({ ...compForm, productionOrderId: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required>
              <option value="">Select Order*</option>
              {orders.filter((o) => o.status !== "Completed" && o.status !== "Cancelled").map((o) => (
                <option key={o._id} value={o._id}>{o.orderNumber} - {o.finishedGoodId?.name}</option>
              ))}
            </select>
            <input type="number" min="0.01" step="any" placeholder="Good Qty*" value={compForm.goodQuantity} onChange={(e) => setCompForm({ ...compForm, goodQuantity: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
            <input type="number" min="0" step="any" placeholder="Wastage Qty" value={compForm.wastageQuantity} onChange={(e) => setCompForm({ ...compForm, wastageQuantity: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
            <input type="number" min="0" step="any" placeholder="Scrap Qty" value={compForm.scrapQuantity} onChange={(e) => setCompForm({ ...compForm, scrapQuantity: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
            <input placeholder="Scrap Notes" value={compForm.scrapNotes} onChange={(e) => setCompForm({ ...compForm, scrapNotes: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
            <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700">Complete & Add FG Stock</button>
          </form>

          <ErpDataTable
            columns={[
              { key: "completionNumber", label: "Completion #" },
              { key: "order", label: "Order #", render: (r) => r.productionOrderId?.orderNumber || "-" },
              { key: "goodQuantity", label: "Good Qty" },
              { key: "wastageQuantity", label: "Wastage" },
              { key: "scrapQuantity", label: "Scrap" },
              { key: "unitCost", label: "Unit Cost", render: (r) => `₹${r.unitCost || 0}` }
            ]}
            data={completions}
            loading={loading}
          />
        </div>
      )}
    </Layout>
  );
}
