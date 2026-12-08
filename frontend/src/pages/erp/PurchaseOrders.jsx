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

export default function PurchaseOrders() {
  const [searchParams] = useSearchParams();
  const supParam = searchParams.get("supplierId") || "";
  const rmParam = searchParams.get("rawMaterialId") || "";

  const [tab, setTab] = useState("orders");
  const [orders, setOrders] = useState([]);
  const [grns, setGrns] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [returns, setReturns] = useState([]);
  const [requisitions, setRequisitions] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [confirmAction, setConfirmAction] = useState(null);

  const [poForm, setPoForm] = useState({ supplierId: supParam, rawMaterialId: rmParam, quantity: "", unitPrice: "", gstRate: "18", notes: "" });
  const [grnForm, setGrnForm] = useState({ poId: "", warehouseId: "", batchNumber: "", acceptedQty: "" });
  const [invForm, setInvForm] = useState({ poId: "", supplierInvoiceNo: "", isInterstate: false });
  const [prForm, setPrForm] = useState({ department: "Production", rawMaterialId: "", quantity: "", notes: "" });
  const [retForm, setRetForm] = useState({ supplierId: "", warehouseId: "", rawMaterialId: "", batchNumber: "DEFAULT", quantity: "", unitPrice: "", reason: "" });

  const loadAll = async () => {
    try {
      const [o, g, inv, ret, req, sup, mat, wh] = await Promise.all([
        API.get("/erp/purchases/orders"),
        API.get("/erp/purchases/grns"),
        API.get("/erp/purchases/invoices"),
        API.get("/erp/purchases/returns"),
        API.get("/erp/purchases/requisitions"),
        API.get("/erp/suppliers"),
        API.get("/erp/raw-materials"),
        API.get("/erp/warehouses")
      ]);
      setOrders(o.data);
      setGrns(g.data);
      setInvoices(inv.data);
      setReturns(ret.data);
      setRequisitions(req.data);
      setSuppliers(sup.data);
      setMaterials(mat.data);
      setWarehouses(wh.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const createPO = async (e) => {
    e.preventDefault();
    try {
      await API.post("/erp/purchases/orders", {
        supplierId: poForm.supplierId,
        notes: poForm.notes,
        items: [{
          rawMaterialId: poForm.rawMaterialId,
          quantity: Number(poForm.quantity),
          unitPrice: Number(poForm.unitPrice),
          gstRate: Number(poForm.gstRate)
        }]
      });
      toast.success("Purchase Order created");
      setPoForm({ supplierId: "", rawMaterialId: "", quantity: "", unitPrice: "", gstRate: "18", notes: "" });
      loadAll();
    } catch (err) {
      toast.error(err?.response?.data?.msg || "Failed to create PO");
    }
  };

  const createGRN = async (e) => {
    e.preventDefault();
    const po = orders.find((o) => o._id === grnForm.poId);
    if (!po || !po.items?.length) return toast.error("Select a valid PO");
    const firstItem = po.items[0];
    const qty = Number(grnForm.acceptedQty) || firstItem.quantity;
    try {
      await API.post("/erp/purchases/grns", {
        poId: po._id,
        warehouseId: grnForm.warehouseId,
        items: [{
          rawMaterialId: firstItem.rawMaterialId._id || firstItem.rawMaterialId,
          orderedQty: firstItem.quantity,
          receivedQty: qty,
          acceptedQty: qty,
          batchNumber: grnForm.batchNumber || undefined,
          unitPrice: firstItem.unitPrice
        }]
      });
      toast.success("GRN created (Pending Approval)");
      setGrnForm({ poId: "", warehouseId: "", batchNumber: "", acceptedQty: "" });
      loadAll();
    } catch (err) {
      toast.error(err?.response?.data?.msg || "Failed to create GRN");
    }
  };

  const createInvoiceFromPO = async (e) => {
    e.preventDefault();
    const po = orders.find((o) => o._id === invForm.poId);
    if (!po) return toast.error("Select a PO");
    try {
      await API.post("/erp/purchases/invoices", {
        supplierId: po.supplierId._id || po.supplierId,
        poId: po._id,
        supplierInvoiceNo: invForm.supplierInvoiceNo,
        isInterstate: invForm.isInterstate,
        items: po.items.map((i) => ({
          rawMaterialId: i.rawMaterialId._id || i.rawMaterialId,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
          gstRate: i.gstRate
        }))
      });
      toast.success("Purchase Invoice created");
      setInvForm({ poId: "", supplierInvoiceNo: "", isInterstate: false });
      loadAll();
    } catch (err) {
      toast.error(err?.response?.data?.msg || "Failed to create invoice");
    }
  };

  const createPR = async (e) => {
    e.preventDefault();
    try {
      await API.post("/erp/purchases/requisitions", {
        department: prForm.department,
        notes: prForm.notes,
        items: [{ rawMaterialId: prForm.rawMaterialId, quantity: Number(prForm.quantity) }]
      });
      toast.success("Purchase Requisition submitted");
      setPrForm({ department: "Production", rawMaterialId: "", quantity: "", notes: "" });
      loadAll();
    } catch (err) {
      toast.error(err?.response?.data?.msg || "Failed to create PR");
    }
  };

  const updatePRStatus = async (id, status) => {
    try {
      await API.put(`/erp/purchases/requisitions/${id}/status`, { status });
      toast.success(`Requisition ${status}`);
      loadAll();
    } catch (err) {
      toast.error(err?.response?.data?.msg || "Failed to update PR");
    }
  };

  const createPurchaseReturn = async (e) => {
    e.preventDefault();
    try {
      await API.post("/erp/purchases/returns", {
        supplierId: retForm.supplierId,
        warehouseId: retForm.warehouseId,
        items: [{
          rawMaterialId: retForm.rawMaterialId,
          batchNumber: retForm.batchNumber || "DEFAULT",
          quantity: Number(retForm.quantity),
          unitPrice: Number(retForm.unitPrice) || 0,
          reason: retForm.reason
        }]
      });
      toast.success("Purchase Return draft created");
      setRetForm({ supplierId: "", warehouseId: "", rawMaterialId: "", batchNumber: "DEFAULT", quantity: "", unitPrice: "", reason: "" });
      loadAll();
    } catch (err) {
      toast.error(err?.response?.data?.msg || "Failed to create return");
    }
  };

  const executeConfirm = async () => {
    if (!confirmAction) return;
    try {
      if (confirmAction.type === "approve_grn") {
        await API.put(`/erp/purchases/grns/${confirmAction.id}/approve`);
        toast.success("GRN approved & raw material stock updated");
      } else if (confirmAction.type === "approve_return") {
        await API.put(`/erp/purchases/returns/${confirmAction.id}/approve`);
        toast.success("Purchase return approved & stock deducted");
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
        <h2 className="text-lg font-semibold text-slate-800">Purchase Management</h2>
        <p className="text-xs text-slate-500">Purchase orders, goods receipt (GRN), supplier invoices & returns</p>
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        {[
          { id: "orders", label: "Purchase Orders" },
          { id: "grns", label: "Goods Received (GRN)" },
          { id: "invoices", label: "Purchase Invoices" },
          { id: "returns", label: "Purchase Returns" },
          { id: "requisitions", label: "Requisitions" }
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
          <form onSubmit={createPO} className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <select value={poForm.supplierId} onChange={(e) => setPoForm({ ...poForm, supplierId: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required>
              <option value="">Supplier*</option>
              {suppliers.map((s) => <option key={s._id} value={s._id}>{s.companyName}</option>)}
            </select>
            <select value={poForm.rawMaterialId} onChange={(e) => {
              const m = materials.find((x) => x._id === e.target.value);
              setPoForm({ ...poForm, rawMaterialId: e.target.value, unitPrice: m?.purchasePrice || "" });
            }} className="border rounded-lg px-3 py-2 text-sm" required>
              <option value="">Raw Material*</option>
              {materials.map((m) => <option key={m._id} value={m._id}>{m.itemCode} - {m.name}</option>)}
            </select>
            <input type="number" min="0.01" step="any" placeholder="Qty*" value={poForm.quantity} onChange={(e) => setPoForm({ ...poForm, quantity: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
            <input type="number" min="0" step="any" placeholder="Unit Price*" value={poForm.unitPrice} onChange={(e) => setPoForm({ ...poForm, unitPrice: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
            <input type="number" min="0" max="100" placeholder="GST %" value={poForm.gstRate} onChange={(e) => setPoForm({ ...poForm, gstRate: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
            <button type="submit" className="bg-gradient-to-r from-[#1d6ef5] to-[#0e57d5] text-white hover:brightness-110 shadow-sm px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">Create PO</button>
          </form>

          <ErpDataTable
            columns={[
              { key: "poNumber", label: "PO #" },
              { key: "supplier", label: "Supplier", accessor: (r) => r.supplierId?.companyName || "", render: (r) => r.supplierId?.companyName || "-" },
              { key: "grandTotal", label: "Grand Total", render: (r) => `₹${Number(r.grandTotal || 0).toLocaleString("en-IN")}` },
              { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
              { key: "orderDate", label: "Date", render: (r) => dayjs(r.orderDate).format("DD MMM YYYY") }
            ]}
            data={orders}
            loading={loading}
          />
        </div>
      )}

      {tab === "grns" && (
        <div className="space-y-6">
          <form onSubmit={createGRN} className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <select value={grnForm.poId} onChange={(e) => setGrnForm({ ...grnForm, poId: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required>
              <option value="">Select PO*</option>
              {orders.filter((o) => o.status !== "Completed" && o.status !== "Cancelled").map((o) => (
                <option key={o._id} value={o._id}>{o.poNumber} ({o.supplierId?.companyName})</option>
              ))}
            </select>
            <select value={grnForm.warehouseId} onChange={(e) => setGrnForm({ ...grnForm, warehouseId: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required>
              <option value="">Receiving Warehouse*</option>
              {warehouses.map((w) => <option key={w._id} value={w._id}>{w.code} - {w.name}</option>)}
            </select>
            <input type="number" min="0" step="any" placeholder="Accepted Qty" value={grnForm.acceptedQty} onChange={(e) => setGrnForm({ ...grnForm, acceptedQty: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
            <input placeholder="Batch Number" value={grnForm.batchNumber} onChange={(e) => setGrnForm({ ...grnForm, batchNumber: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
            <button type="submit" className="bg-gradient-to-r from-[#1d6ef5] to-[#0e57d5] text-white hover:brightness-110 shadow-sm px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">Create GRN</button>
          </form>

          <ErpDataTable
            columns={[
              { key: "grnNumber", label: "GRN #" },
              { key: "po", label: "PO #", render: (r) => r.poId?.poNumber || "-" },
              { key: "supplier", label: "Supplier", render: (r) => r.supplierId?.companyName || "-" },
              { key: "warehouse", label: "Warehouse", render: (r) => r.warehouseId?.name || "-" },
              { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
              {
                key: "action",
                label: "Action",
                sortable: false,
                render: (r) =>
                  r.status === "Pending_Approval" ? (
                    <button onClick={() => setConfirmAction({ type: "approve_grn", id: r._id })} className="bg-green-600 text-white px-3 py-1 rounded text-xs hover:bg-green-700">
                      Approve & Add Stock
                    </button>
                  ) : (
                    <span className="text-xs text-gray-400">Stock Added</span>
                  )
              }
            ]}
            data={grns}
            loading={loading}
          />
        </div>
      )}

      {tab === "invoices" && (
        <div className="space-y-6">
          <form onSubmit={createInvoiceFromPO} className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-3 items-center">
            <select value={invForm.poId} onChange={(e) => setInvForm({ ...invForm, poId: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required>
              <option value="">Select PO to Bill*</option>
              {orders.map((o) => <option key={o._id} value={o._id}>{o.poNumber} - ₹{o.grandTotal}</option>)}
            </select>
            <input placeholder="Supplier Bill No." value={invForm.supplierInvoiceNo} onChange={(e) => setInvForm({ ...invForm, supplierInvoiceNo: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={invForm.isInterstate} onChange={(e) => setInvForm({ ...invForm, isInterstate: e.target.checked })} />
              Interstate (IGST)
            </label>
            <button type="submit" className="bg-gradient-to-r from-[#1d6ef5] to-[#0e57d5] text-white hover:brightness-110 shadow-sm px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">Generate Purchase Invoice</button>
          </form>

          <ErpDataTable
            columns={[
              { key: "invoiceNumber", label: "Invoice #" },
              { key: "supplier", label: "Supplier", render: (r) => r.supplierId?.companyName || "-" },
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
          <form onSubmit={createPurchaseReturn} className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <select value={retForm.supplierId} onChange={(e) => setRetForm({ ...retForm, supplierId: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required>
              <option value="">Supplier*</option>
              {suppliers.map((s) => <option key={s._id} value={s._id}>{s.companyName}</option>)}
            </select>
            <select value={retForm.warehouseId} onChange={(e) => setRetForm({ ...retForm, warehouseId: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required>
              <option value="">Warehouse*</option>
              {warehouses.map((w) => <option key={w._id} value={w._id}>{w.code} - {w.name}</option>)}
            </select>
            <select value={retForm.rawMaterialId} onChange={(e) => {
              const m = materials.find((x) => x._id === e.target.value);
              setRetForm({ ...retForm, rawMaterialId: e.target.value, unitPrice: m?.purchasePrice || "" });
            }} className="border rounded-lg px-3 py-2 text-sm" required>
              <option value="">Raw Material*</option>
              {materials.map((m) => <option key={m._id} value={m._id}>{m.itemCode} - {m.name}</option>)}
            </select>
            <input type="number" min="0.01" step="any" placeholder="Return Qty*" value={retForm.quantity} onChange={(e) => setRetForm({ ...retForm, quantity: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
            <input placeholder="Reason" value={retForm.reason} onChange={(e) => setRetForm({ ...retForm, reason: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
            <button type="submit" className="bg-gradient-to-r from-[#1d6ef5] to-[#0e57d5] text-white hover:brightness-110 shadow-sm px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">Create Return</button>
          </form>

          <ErpDataTable
            columns={[
              { key: "returnNumber", label: "Return #" },
              { key: "supplier", label: "Supplier", render: (r) => r.supplierId?.companyName || "-" },
              { key: "totalAmount", label: "Amount", render: (r) => `₹${r.totalAmount || 0}` },
              { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
              {
                key: "action",
                label: "Action",
                sortable: false,
                render: (r) =>
                  r.status === "Draft" ? (
                    <button onClick={() => setConfirmAction({ type: "approve_return", id: r._id })} className="bg-amber-600 text-white px-3 py-1 rounded text-xs">
                      Approve Return
                    </button>
                  ) : (
                    <span className="text-xs text-gray-400">Processed</span>
                  )
              }
            ]}
            data={returns}
            loading={loading}
          />
        </div>
      )}

      {tab === "requisitions" && (
        <div className="space-y-6">
          <form onSubmit={createPR} className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <input placeholder="Department" value={prForm.department} onChange={(e) => setPrForm({ ...prForm, department: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
            <select value={prForm.rawMaterialId} onChange={(e) => setPrForm({ ...prForm, rawMaterialId: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required>
              <option value="">Raw Material*</option>
              {materials.map((m) => <option key={m._id} value={m._id}>{m.itemCode} - {m.name}</option>)}
            </select>
            <input type="number" min="0.01" step="any" placeholder="Required Qty*" value={prForm.quantity} onChange={(e) => setPrForm({ ...prForm, quantity: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
            <input placeholder="Notes" value={prForm.notes} onChange={(e) => setPrForm({ ...prForm, notes: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
            <button type="submit" className="bg-gradient-to-r from-[#1d6ef5] to-[#0e57d5] text-white hover:brightness-110 shadow-sm px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">Create Requisition</button>
          </form>

          <ErpDataTable
            columns={[
              { key: "prNumber", label: "PR #" },
              { key: "department", label: "Department" },
              { key: "requestedBy", label: "Requested By", render: (r) => r.requestedBy?.name || "-" },
              { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
              {
                key: "action",
                label: "Action",
                sortable: false,
                render: (r) =>
                  r.status === "Pending" ? (
                    <div className="flex gap-2">
                      <button onClick={() => updatePRStatus(r._id, "Approved")} className="bg-green-600 text-white px-2.5 py-1 rounded text-xs">Approve</button>
                      <button onClick={() => updatePRStatus(r._id, "Rejected")} className="bg-red-600 text-white px-2.5 py-1 rounded text-xs">Reject</button>
                    </div>
                  ) : (
                    <span className="text-xs text-gray-400">-</span>
                  )
              }
            ]}
            data={requisitions}
            loading={loading}
          />
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title="Confirm Inventory Action"
        message={
          confirmAction?.type === "approve_grn"
            ? "Approving this GRN will increase raw material inventory and update the Purchase Order."
            : "Approving this purchase return will deduct stock from the warehouse."
        }
        onConfirm={executeConfirm}
        onCancel={() => setConfirmAction(null)}
      />
    </Layout>
  );
}
