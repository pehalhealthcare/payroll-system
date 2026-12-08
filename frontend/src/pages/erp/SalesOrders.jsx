import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Layout from "../../components/layout/Layout";
import API from "../../services/api";
import ErpDataTable from "../../components/erp/ErpDataTable";
import ErpWorkflowBar from "../../components/erp/ErpWorkflowBar";
import StatusBadge from "../../components/erp/StatusBadge";
import ConfirmDialog from "../../components/erp/ConfirmDialog";
import toast from "react-hot-toast";
import dayjs from "dayjs";

export default function SalesOrders() {
  const [searchParams] = useSearchParams();
  const custParam = searchParams.get("customerId") || "";

  const [tab, setTab] = useState("orders");
  const [orders, setOrders] = useState([]);
  const [challans, setChallans] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [returns, setReturns] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [rawMaterials, setRawMaterials] = useState([]);
  const [finishedGoods, setFinishedGoods] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [stocks, setStocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [confirmAction, setConfirmAction] = useState(null);

  const [soForm, setSoForm] = useState({ customerId: custParam, itemType: "FinishedGood", itemId: "", quantity: "", unitPrice: "", gstRate: "18" });
  const [dcForm, setDcForm] = useState({ soId: "", warehouseId: "", vehicleNumber: "", batchNumber: "DEFAULT" });
  const [invForm, setInvForm] = useState({ soId: "", isInterstate: false });
  const [retForm, setRetForm] = useState({ customerId: "", warehouseId: "", itemType: "FinishedGood", itemId: "", batchNumber: "DEFAULT", quantity: "", unitPrice: "", notes: "" });

  const loadAll = async () => {
    try {
      const [o, c, inv, ret, cust, rm, fg, wh, st] = await Promise.all([
        API.get("/erp/sales/orders"),
        API.get("/erp/sales/challans"),
        API.get("/erp/sales/invoices"),
        API.get("/erp/sales/returns"),
        API.get("/erp/customers"),
        API.get("/erp/raw-materials"),
        API.get("/erp/manufacturing/finished-goods"),
        API.get("/erp/warehouses"),
        API.get("/erp/inventory/stock")
      ]);
      setOrders(o.data);
      setChallans(c.data);
      setInvoices(inv.data);
      setReturns(ret.data);
      setCustomers(cust.data);
      setRawMaterials(rm.data);
      setFinishedGoods(fg.data);
      setWarehouses(wh.data);
      setStocks(st.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const itemPool = soForm.itemType === "RawMaterial" ? rawMaterials : finishedGoods;

  const createSO = async (e) => {
    e.preventDefault();
    try {
      await API.post("/erp/sales/orders", {
        customerId: soForm.customerId,
        items: [{
          itemType: soForm.itemType,
          itemId: soForm.itemId,
          quantity: Number(soForm.quantity),
          unitPrice: Number(soForm.unitPrice),
          gstRate: Number(soForm.gstRate)
        }]
      });
      toast.success("Sales Order created");
      setSoForm({ customerId: "", itemType: "FinishedGood", itemId: "", quantity: "", unitPrice: "", gstRate: "18" });
      loadAll();
    } catch (err) {
      toast.error(err?.response?.data?.msg || "Failed to create sales order");
    }
  };

  const createChallan = async (e) => {
    e.preventDefault();
    const so = orders.find((o) => o._id === dcForm.soId);
    if (!so || !so.items?.length) return toast.error("Select a valid Sales Order");
    try {
      await API.post("/erp/sales/challans", {
        soId: so._id,
        warehouseId: dcForm.warehouseId,
        vehicleNumber: dcForm.vehicleNumber,
        items: so.items.map((i) => ({
          itemType: i.itemType,
          itemId: i.itemId._id || i.itemId,
          batchNumber: dcForm.batchNumber || "DEFAULT",
          quantity: i.quantity
        }))
      });
      toast.success("Delivery Challan created");
      setDcForm({ soId: "", warehouseId: "", vehicleNumber: "", batchNumber: "DEFAULT" });
      loadAll();
    } catch (err) {
      toast.error(err?.response?.data?.msg || "Failed to create challan");
    }
  };

  const createInvoiceFromSO = async (e) => {
    e.preventDefault();
    const so = orders.find((o) => o._id === invForm.soId);
    if (!so) return toast.error("Select a Sales Order");
    try {
      await API.post("/erp/sales/invoices", {
        customerId: so.customerId._id || so.customerId,
        soId: so._id,
        isInterstate: invForm.isInterstate,
        items: so.items.map((i) => ({
          itemType: i.itemType,
          itemId: i.itemId._id || i.itemId,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
          gstRate: i.gstRate
        }))
      });
      toast.success("Sales Invoice generated");
      setInvForm({ soId: "", isInterstate: false });
      loadAll();
    } catch (err) {
      toast.error(err?.response?.data?.msg || "Failed to generate invoice");
    }
  };

  const createSalesReturn = async (e) => {
    e.preventDefault();
    try {
      await API.post("/erp/sales/returns", {
        customerId: retForm.customerId,
        warehouseId: retForm.warehouseId,
        notes: retForm.notes,
        items: [{
          itemType: retForm.itemType,
          itemId: retForm.itemId,
          batchNumber: retForm.batchNumber || "DEFAULT",
          quantity: Number(retForm.quantity),
          unitPrice: Number(retForm.unitPrice) || 0
        }]
      });
      toast.success("Sales Return created (Pending Inspection)");
      setRetForm({ customerId: "", warehouseId: "", itemType: "FinishedGood", itemId: "", batchNumber: "DEFAULT", quantity: "", unitPrice: "", notes: "" });
      loadAll();
    } catch (err) {
      toast.error(err?.response?.data?.msg || "Failed to create sales return");
    }
  };

  const executeConfirm = async () => {
    if (!confirmAction) return;
    try {
      if (confirmAction.type === "dispatch") {
        await API.put(`/erp/sales/challans/${confirmAction.id}/dispatch`);
        toast.success("Dispatched & inventory deducted");
      } else if (confirmAction.type === "inspect_return") {
        await API.put(`/erp/sales/returns/${confirmAction.id}/inspect`, { inspectionStatus: "Approved" });
        toast.success("Sales return approved & stock restored");
      }
      setConfirmAction(null);
      loadAll();
    } catch (err) {
      toast.error(err?.response?.data?.msg || "Action failed");
    }
  };

  return (
    <Layout>
      <ErpWorkflowBar />
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-slate-800">Sales & Dispatch Management</h2>
        <p className="text-xs text-slate-500">Sell raw materials directly or manufactured finished goods</p>
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        {[
          { id: "orders", label: "Sales Orders" },
          { id: "challans", label: "Delivery Challans / Dispatch" },
          { id: "invoices", label: "Sales Invoices" },
          { id: "returns", label: "Sales Returns" }
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-lg text-sm font-medium border ${
              tab === t.id ? "bg-gradient-to-r from-[#1d6ef5] to-[#0e57d5] text-white border-transparent shadow-sm" : "bg-white text-gray-700 hover:bg-gray-50"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "orders" && (
        <div className="space-y-6">
          <form onSubmit={createSO} className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
            <select value={soForm.customerId} onChange={(e) => setSoForm({ ...soForm, customerId: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required>
              <option value="">Customer*</option>
              {customers.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
            <select value={soForm.itemType} onChange={(e) => setSoForm({ ...soForm, itemType: e.target.value, itemId: "", unitPrice: "" })} className="border rounded-lg px-3 py-2 text-sm">
              <option value="FinishedGood">Finished Good</option>
              <option value="RawMaterial">Raw Material (Direct)</option>
            </select>
            <select value={soForm.itemId} onChange={(e) => {
              const item = itemPool.find((x) => x._id === e.target.value);
              setSoForm({ ...soForm, itemId: e.target.value, unitPrice: item?.sellingPrice || "" });
            }} className="border rounded-lg px-3 py-2 text-sm" required>
              <option value="">Select Item*</option>
              {itemPool.map((i) => <option key={i._id} value={i._id}>{i.itemCode} - {i.name} ({i.currentStock})</option>)}
            </select>
            <input type="number" min="0.01" step="any" placeholder="Qty*" value={soForm.quantity} onChange={(e) => setSoForm({ ...soForm, quantity: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
            <input type="number" min="0" step="any" placeholder="Unit Price*" value={soForm.unitPrice} onChange={(e) => setSoForm({ ...soForm, unitPrice: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
            <input type="number" min="0" max="100" placeholder="GST %" value={soForm.gstRate} onChange={(e) => setSoForm({ ...soForm, gstRate: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
            <button type="submit" className="bg-gradient-to-r from-[#1d6ef5] to-[#0e57d5] text-white hover:brightness-110 shadow-sm px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">Create SO</button>
          </form>

          <ErpDataTable
            columns={[
              { key: "soNumber", label: "SO #" },
              { key: "customer", label: "Customer", accessor: (r) => r.customerId?.name || "", render: (r) => r.customerId?.name || "-" },
              { key: "grandTotal", label: "Grand Total", render: (r) => `₹${Number(r.grandTotal || 0).toLocaleString("en-IN")}` },
              { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
              { key: "orderDate", label: "Date", render: (r) => dayjs(r.orderDate).format("DD MMM YYYY") }
            ]}
            data={orders}
            loading={loading}
          />
        </div>
      )}

      {tab === "challans" && (
        <div className="space-y-6">
          <form onSubmit={createChallan} className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <select value={dcForm.soId} onChange={(e) => setDcForm({ ...dcForm, soId: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required>
              <option value="">Select Sales Order*</option>
              {orders.filter((o) => o.status !== "Dispatched" && o.status !== "Cancelled").map((o) => (
                <option key={o._id} value={o._id}>{o.soNumber} ({o.customerId?.name})</option>
              ))}
            </select>
            <select value={dcForm.warehouseId} onChange={(e) => {
              const whId = e.target.value;
              const so = orders.find((o) => o._id === dcForm.soId);
              const firstItem = so?.items?.[0];
              const firstItemId = firstItem?.itemId?._id || firstItem?.itemId;
              const matchingBatch = stocks.find(
                (s) => s.warehouseId?._id === whId && (s.itemId?._id || s.itemId) === firstItemId && s.quantity > 0
              );
              setDcForm({ ...dcForm, warehouseId: whId, batchNumber: matchingBatch ? matchingBatch.batchNumber : dcForm.batchNumber });
            }} className="border rounded-lg px-3 py-2 text-sm" required>
              <option value="">Dispatch Warehouse*</option>
              {warehouses.map((w) => <option key={w._id} value={w._id}>{w.code} - {w.name}</option>)}
            </select>
            <div>
              <input
                list="dc-batch-options"
                placeholder="Batch Number"
                value={dcForm.batchNumber}
                onChange={(e) => setDcForm({ ...dcForm, batchNumber: e.target.value })}
                className="w-full border rounded-lg px-3 py-2 text-sm"
              />
              <datalist id="dc-batch-options">
                {stocks
                  .filter((s) => s.quantity > 0 && (!dcForm.warehouseId || s.warehouseId?._id === dcForm.warehouseId))
                  .map((s) => (
                    <option key={s._id} value={s.batchNumber}>
                      {s.itemId?.itemCode} - {s.batchNumber} (Avail: {s.quantity})
                    </option>
                  ))}
              </datalist>
            </div>
            <input placeholder="Vehicle Number" value={dcForm.vehicleNumber} onChange={(e) => setDcForm({ ...dcForm, vehicleNumber: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
            <button type="submit" className="bg-gradient-to-r from-[#1d6ef5] to-[#0e57d5] text-white hover:brightness-110 shadow-sm px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">Create Challan</button>
          </form>

          <ErpDataTable
            columns={[
              { key: "challanNumber", label: "Challan #" },
              { key: "so", label: "SO #", render: (r) => r.soId?.soNumber || "-" },
              { key: "customer", label: "Customer", render: (r) => r.customerId?.name || "-" },
              { key: "warehouse", label: "Warehouse", render: (r) => r.warehouseId?.name || "-" },
              { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
              {
                key: "action",
                label: "Action",
                sortable: false,
                render: (r) =>
                  r.status === "Pending" ? (
                    <button onClick={() => setConfirmAction({ type: "dispatch", id: r._id })} className="bg-green-600 text-white px-3 py-1 rounded text-xs hover:bg-green-700">
                      Dispatch & Deduct Stock
                    </button>
                  ) : (
                    <span className="text-xs text-gray-400">Dispatched</span>
                  )
              }
            ]}
            data={challans}
            loading={loading}
          />
        </div>
      )}

      {tab === "invoices" && (
        <div className="space-y-6">
          <form onSubmit={createInvoiceFromSO} className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-3 items-center">
            <select value={invForm.soId} onChange={(e) => setInvForm({ ...invForm, soId: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required>
              <option value="">Select Sales Order to Invoice*</option>
              {orders.map((o) => <option key={o._id} value={o._id}>{o.soNumber} - ₹{o.grandTotal}</option>)}
            </select>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={invForm.isInterstate} onChange={(e) => setInvForm({ ...invForm, isInterstate: e.target.checked })} />
              Interstate (IGST)
            </label>
            <button type="submit" className="bg-gradient-to-r from-[#1d6ef5] to-[#0e57d5] text-white hover:brightness-110 shadow-sm px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">Generate Sales Invoice</button>
          </form>

          <ErpDataTable
            columns={[
              { key: "invoiceNumber", label: "Invoice #" },
              { key: "customer", label: "Customer", render: (r) => r.customerId?.name || "-" },
              { key: "grandTotal", label: "Total", render: (r) => `₹${Number(r.grandTotal || 0).toLocaleString("en-IN")}` },
              { key: "balanceDue", label: "Balance Due", render: (r) => `₹${Number(r.balanceDue || 0).toLocaleString("en-IN")}` },
              { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> }
            ]}
            data={invoices}
            loading={loading}
          />
        </div>
      )}

      {tab === "returns" && (
        <div className="space-y-6">
          <form onSubmit={createSalesReturn} className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <select value={retForm.customerId} onChange={(e) => setRetForm({ ...retForm, customerId: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required>
              <option value="">Customer*</option>
              {customers.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
            <select value={retForm.warehouseId} onChange={(e) => setRetForm({ ...retForm, warehouseId: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required>
              <option value="">Receiving Warehouse*</option>
              {warehouses.map((w) => <option key={w._id} value={w._id}>{w.code} - {w.name}</option>)}
            </select>
            <select value={retForm.itemType} onChange={(e) => setRetForm({ ...retForm, itemType: e.target.value, itemId: "" })} className="border rounded-lg px-3 py-2 text-sm">
              <option value="FinishedGood">Finished Good</option>
              <option value="RawMaterial">Raw Material</option>
            </select>
            <select value={retForm.itemId} onChange={(e) => {
              const pool = retForm.itemType === "RawMaterial" ? rawMaterials : finishedGoods;
              const it = pool.find((x) => x._id === e.target.value);
              setRetForm({ ...retForm, itemId: e.target.value, unitPrice: it?.sellingPrice || "" });
            }} className="border rounded-lg px-3 py-2 text-sm" required>
              <option value="">Select Item*</option>
              {(retForm.itemType === "RawMaterial" ? rawMaterials : finishedGoods).map((i) => (
                <option key={i._id} value={i._id}>{i.itemCode} - {i.name}</option>
              ))}
            </select>
            <input type="number" min="0.01" step="any" placeholder="Return Qty*" value={retForm.quantity} onChange={(e) => setRetForm({ ...retForm, quantity: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
            <button type="submit" className="bg-gradient-to-r from-[#1d6ef5] to-[#0e57d5] text-white hover:brightness-110 shadow-sm px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">Log Sales Return</button>
          </form>

          <ErpDataTable
            columns={[
              { key: "returnNumber", label: "Return #" },
              { key: "customer", label: "Customer", render: (r) => r.customerId?.name || "-" },
              { key: "totalAmount", label: "Amount", render: (r) => `₹${r.totalAmount || 0}` },
              { key: "inspectionStatus", label: "Inspection", render: (r) => <StatusBadge status={r.inspectionStatus} /> },
              {
                key: "action",
                label: "Action",
                sortable: false,
                render: (r) =>
                  r.inspectionStatus === "Pending" ? (
                    <button onClick={() => setConfirmAction({ type: "inspect_return", id: r._id })} className="bg-green-600 text-white px-3 py-1 rounded text-xs">
                      Approve Inspection
                    </button>
                  ) : (
                    <span className="text-xs text-gray-400">Inspected</span>
                  )
              }
            ]}
            data={returns}
            loading={loading}
          />
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title="Confirm Sales Transaction"
        message={
          confirmAction?.type === "dispatch"
            ? "Dispatching this challan will deduct inventory from the selected warehouse."
            : "Approving inspection will restore returned items to warehouse inventory."
        }
        onConfirm={executeConfirm}
        onCancel={() => setConfirmAction(null)}
      />
    </Layout>
  );
}
