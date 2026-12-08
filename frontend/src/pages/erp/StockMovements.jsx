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

export default function StockMovements() {
  const [searchParams] = useSearchParams();
  const whParam = searchParams.get("warehouseId") || "";

  const [tab, setTab] = useState("stock");
  const [stocks, setStocks] = useState([]);
  const [ledger, setLedger] = useState([]);
  const [transfers, setTransfers] = useState([]);
  const [verifications, setVerifications] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [rawMaterials, setRawMaterials] = useState([]);
  const [finishedGoods, setFinishedGoods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [confirmApproveId, setConfirmApproveId] = useState(null);

  const [adjForm, setAdjForm] = useState({
    itemType: "RawMaterial",
    itemId: "",
    warehouseId: "",
    batchNumber: "DEFAULT",
    adjType: "increase",
    quantityChange: "",
    notes: ""
  });

  const [trfForm, setTrfForm] = useState({
    fromWarehouseId: "",
    toWarehouseId: "",
    itemType: "RawMaterial",
    itemId: "",
    batchNumber: "DEFAULT",
    quantity: "",
    notes: ""
  });

  const [verForm, setVerForm] = useState({
    warehouseId: "",
    itemType: "RawMaterial",
    itemId: "",
    batchNumber: "DEFAULT",
    physicalQty: "",
    notes: ""
  });

  const loadAll = async () => {
    try {
      const [s, l, t, v, w, rm, fg] = await Promise.all([
        API.get("/erp/inventory/stock"),
        API.get("/erp/inventory/ledger"),
        API.get("/erp/inventory/transfers"),
        API.get("/erp/inventory/verifications"),
        API.get("/erp/warehouses"),
        API.get("/erp/raw-materials"),
        API.get("/erp/manufacturing/finished-goods")
      ]);
      setStocks(s.data);
      setLedger(l.data);
      setTransfers(t.data);
      setVerifications(v.data);
      setWarehouses(w.data);
      setRawMaterials(rm.data);
      setFinishedGoods(fg.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const submitAdjustment = async (e) => {
    e.preventDefault();
    const qty = Number(adjForm.quantityChange);
    if (!qty || qty <= 0) {
      return toast.error("Quantity must be greater than 0");
    }
    try {
      const signedQty = adjForm.adjType === "decrease" ? -qty : qty;
      await API.post("/erp/inventory/adjust", {
        ...adjForm,
        quantityChange: signedQty
      });
      toast.success("Stock adjusted");
      setAdjForm({ ...adjForm, quantityChange: "", notes: "" });
      loadAll();
    } catch (err) {
      toast.error(err?.response?.data?.msg || "Adjustment failed");
    }
  };

  const submitTransfer = async (e) => {
    e.preventDefault();
    try {
      await API.post("/erp/inventory/transfers", {
        fromWarehouseId: trfForm.fromWarehouseId,
        toWarehouseId: trfForm.toWarehouseId,
        notes: trfForm.notes,
        items: [{ itemType: trfForm.itemType, itemId: trfForm.itemId, batchNumber: trfForm.batchNumber, quantity: Number(trfForm.quantity) }]
      });
      toast.success("Stock transferred");
      setTrfForm({ ...trfForm, quantity: "", notes: "" });
      loadAll();
    } catch (err) {
      toast.error(err?.response?.data?.msg || "Transfer failed");
    }
  };

  const submitVerification = async (e) => {
    e.preventDefault();
    try {
      await API.post("/erp/inventory/verifications", {
        warehouseId: verForm.warehouseId,
        notes: verForm.notes,
        items: [{ itemType: verForm.itemType, itemId: verForm.itemId, batchNumber: verForm.batchNumber || "DEFAULT", physicalQty: Number(verForm.physicalQty) }]
      });
      toast.success("Physical verification draft created");
      setVerForm({ ...verForm, physicalQty: "", notes: "" });
      loadAll();
    } catch (err) {
      toast.error(err?.response?.data?.msg || "Failed to create verification");
    }
  };

  const approveVerification = async () => {
    if (!confirmApproveId) return;
    try {
      await API.put(`/erp/inventory/verifications/${confirmApproveId}/approve`);
      toast.success("Verification approved & stock reconciled");
      setConfirmApproveId(null);
      loadAll();
    } catch (err) {
      toast.error(err?.response?.data?.msg || "Failed to approve verification");
    }
  };

  const stockCols = [
    { key: "itemType", label: "Type" },
    { key: "item", label: "Item", accessor: (r) => r.itemId?.name || "", render: (r) => `${r.itemId?.itemCode || ""} - ${r.itemId?.name || ""}` },
    { key: "warehouse", label: "Warehouse", accessor: (r) => r.warehouseId?.name || "", render: (r) => r.warehouseId?.name || "-" },
    { key: "batchNumber", label: "Batch" },
    { key: "quantity", label: "Quantity", render: (r) => `${r.quantity} ${r.itemId?.unit || ""}` },
    { key: "unitCost", label: "Unit Cost", render: (r) => `₹${r.unitCost || 0}` }
  ];

  const ledgerCols = [
    { key: "transactionRef", label: "Txn Ref" },
    { key: "transactionType", label: "Type", render: (r) => <StatusBadge status={r.transactionType} /> },
    { key: "item", label: "Item", accessor: (r) => r.itemId?.name || "", render: (r) => `${r.itemId?.itemCode || ""} - ${r.itemId?.name || ""}` },
    { key: "warehouse", label: "Warehouse", accessor: (r) => r.warehouseId?.name || "", render: (r) => r.warehouseId?.name || "-" },
    { key: "batchNumber", label: "Batch" },
    {
      key: "quantityChange",
      label: "Change",
      render: (r) => (
        <span className={r.quantityChange >= 0 ? "text-green-600 font-semibold" : "text-red-600 font-semibold"}>
          {r.quantityChange >= 0 ? `IN ${r.quantityChange}` : `OUT ${Math.abs(r.quantityChange)}`}
        </span>
      )
    },
    { key: "balanceAfter", label: "Balance" },
    { key: "referenceDocNumber", label: "Ref Doc" },
    { key: "createdAt", label: "Date", render: (r) => dayjs(r.createdAt).format("DD MMM YYYY HH:mm") }
  ];

  const findAvailableBatch = (warehouseId, itemType, itemId) => {
    if (!warehouseId || !itemId) return "DEFAULT";
    const match = stocks.find(
      (s) =>
        s.warehouseId?._id === warehouseId &&
        s.itemType === itemType &&
        (s.itemId?._id || s.itemId) === itemId &&
        s.quantity > 0
    );
    return match ? match.batchNumber : "DEFAULT";
  };

  const itemOptions = (type) => (type === "RawMaterial" ? rawMaterials : finishedGoods);

  return (
    <Layout>
      <ErpWorkflowBar />
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-slate-800">Warehouse Inventory & Stock Ledger</h2>
        <p className="text-xs text-slate-500">Batch-wise stock, immutable movement ledger, transfers & adjustments</p>
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        {[
          { id: "stock", label: "Warehouse & Batch Stock" },
          { id: "ledger", label: "Stock Ledger" },
          { id: "transfer", label: "Stock Transfer" },
          { id: "adjust", label: "Stock Adjustment" },
          { id: "verify", label: "Physical Verification" }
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

      {tab === "stock" && (
        <ErpDataTable
          columns={stockCols}
          data={whParam ? stocks.filter((s) => s.warehouseId?._id === whParam) : stocks}
          loading={loading}
          searchPlaceholder="Search stock..."
        />
      )}
      {tab === "ledger" && <ErpDataTable columns={ledgerCols} data={ledger} loading={loading} searchPlaceholder="Search ledger..." />}

      {tab === "transfer" && (
        <div className="space-y-6">
          <form onSubmit={submitTransfer} className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <select value={trfForm.fromWarehouseId} onChange={(e) => {
              const whId = e.target.value;
              setTrfForm({ ...trfForm, fromWarehouseId: whId, batchNumber: findAvailableBatch(whId, trfForm.itemType, trfForm.itemId) });
            }} className="border rounded-lg px-3 py-2 text-sm" required>
              <option value="">From Warehouse*</option>
              {warehouses.map((w) => <option key={w._id} value={w._id}>{w.code} - {w.name}</option>)}
            </select>
            <select value={trfForm.toWarehouseId} onChange={(e) => setTrfForm({ ...trfForm, toWarehouseId: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required>
              <option value="">To Warehouse*</option>
              {warehouses.map((w) => <option key={w._id} value={w._id}>{w.code} - {w.name}</option>)}
            </select>
            <select value={trfForm.itemType} onChange={(e) => setTrfForm({ ...trfForm, itemType: e.target.value, itemId: "", batchNumber: "DEFAULT" })} className="border rounded-lg px-3 py-2 text-sm">
              <option value="RawMaterial">Raw Material</option>
              <option value="FinishedGood">Finished Good</option>
            </select>
            <select value={trfForm.itemId} onChange={(e) => {
              const itemId = e.target.value;
              setTrfForm({ ...trfForm, itemId, batchNumber: findAvailableBatch(trfForm.fromWarehouseId, trfForm.itemType, itemId) });
            }} className="border rounded-lg px-3 py-2 text-sm" required>
              <option value="">Select Item*</option>
              {itemOptions(trfForm.itemType).map((i) => <option key={i._id} value={i._id}>{i.itemCode} - {i.name} (Total: {i.currentStock || 0})</option>)}
            </select>
            <div>
              <input
                list="trf-batch-options"
                placeholder="Batch Number"
                value={trfForm.batchNumber}
                onChange={(e) => setTrfForm({ ...trfForm, batchNumber: e.target.value })}
                className="w-full border rounded-lg px-3 py-2 text-sm"
              />
              <datalist id="trf-batch-options">
                {stocks
                  .filter((s) => s.quantity > 0 && (!trfForm.fromWarehouseId || s.warehouseId?._id === trfForm.fromWarehouseId) && (!trfForm.itemId || (s.itemId?._id || s.itemId) === trfForm.itemId))
                  .map((s) => (
                    <option key={s._id} value={s.batchNumber}>
                      {s.itemId?.itemCode} - {s.batchNumber} (Avail: {s.quantity})
                    </option>
                  ))}
              </datalist>
            </div>
            <input type="number" min="0.01" step="any" placeholder="Quantity*" value={trfForm.quantity} onChange={(e) => setTrfForm({ ...trfForm, quantity: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
            <input placeholder="Notes" value={trfForm.notes} onChange={(e) => setTrfForm({ ...trfForm, notes: e.target.value })} className="border rounded-lg px-3 py-2 text-sm md:col-span-2" />
            <button type="submit" className="bg-gradient-to-r from-[#1d6ef5] to-[#0e57d5] text-white hover:brightness-110 shadow-sm px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">
              Execute Transfer
            </button>
          </form>

          <ErpDataTable
            columns={[
              { key: "transferNumber", label: "Transfer #" },
              { key: "from", label: "From", render: (r) => r.fromWarehouseId?.name || "-" },
              { key: "to", label: "To", render: (r) => r.toWarehouseId?.name || "-" },
              { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
              { key: "createdAt", label: "Date", render: (r) => dayjs(r.createdAt).format("DD MMM YYYY") }
            ]}
            data={transfers}
            loading={loading}
          />
        </div>
      )}

      {tab === "adjust" && (
        <form onSubmit={submitAdjustment} className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <select value={adjForm.itemType} onChange={(e) => setAdjForm({ ...adjForm, itemType: e.target.value, itemId: "", batchNumber: "DEFAULT" })} className="border rounded-lg px-3 py-2 text-sm">
            <option value="RawMaterial">Raw Material</option>
            <option value="FinishedGood">Finished Good</option>
          </select>
          <select value={adjForm.itemId} onChange={(e) => {
            const itemId = e.target.value;
            setAdjForm({ ...adjForm, itemId, batchNumber: findAvailableBatch(adjForm.warehouseId, adjForm.itemType, itemId) });
          }} className="border rounded-lg px-3 py-2 text-sm" required>
            <option value="">Select Item*</option>
            {itemOptions(adjForm.itemType).map((i) => <option key={i._id} value={i._id}>{i.itemCode} - {i.name}</option>)}
          </select>
          <select value={adjForm.warehouseId} onChange={(e) => {
            const whId = e.target.value;
            setAdjForm({ ...adjForm, warehouseId: whId, batchNumber: findAvailableBatch(whId, adjForm.itemType, adjForm.itemId) });
          }} className="border rounded-lg px-3 py-2 text-sm" required>
            <option value="">Select Warehouse*</option>
            {warehouses.map((w) => <option key={w._id} value={w._id}>{w.code} - {w.name}</option>)}
          </select>
          <input list="adj-batch-options" placeholder="Batch Number" value={adjForm.batchNumber} onChange={(e) => setAdjForm({ ...adjForm, batchNumber: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <datalist id="adj-batch-options">
            {stocks
              .filter((s) => (!adjForm.warehouseId || s.warehouseId?._id === adjForm.warehouseId) && (!adjForm.itemId || (s.itemId?._id || s.itemId) === adjForm.itemId))
              .map((s) => (
                <option key={s._id} value={s.batchNumber}>
                  {s.itemId?.itemCode} - {s.batchNumber} (Avail: {s.quantity})
                </option>
              ))}
          </datalist>
          <div className="flex gap-2">
            <select value={adjForm.adjType} onChange={(e) => setAdjForm({ ...adjForm, adjType: e.target.value })} className="border rounded-lg px-3 py-2 text-sm">
              <option value="increase">Increase (+)</option>
              <option value="decrease">Decrease (-)</option>
            </select>
            <input type="number" min="0.01" step="any" placeholder="Quantity*" value={adjForm.quantityChange} onChange={(e) => setAdjForm({ ...adjForm, quantityChange: e.target.value })} className="border rounded-lg px-3 py-2 text-sm flex-1" required />
          </div>
          <input placeholder="Reason / Notes*" value={adjForm.notes} onChange={(e) => setAdjForm({ ...adjForm, notes: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
          <div className="md:col-span-3 flex justify-end">
            <button type="submit" className="bg-amber-600 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-amber-700">
              Record Stock Adjustment
            </button>
          </div>
        </form>
      )}

      {tab === "verify" && (
        <div className="space-y-6">
          <form onSubmit={submitVerification} className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <select value={verForm.warehouseId} onChange={(e) => setVerForm({ ...verForm, warehouseId: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required>
              <option value="">Warehouse*</option>
              {warehouses.map((w) => <option key={w._id} value={w._id}>{w.code} - {w.name}</option>)}
            </select>
            <select value={verForm.itemType} onChange={(e) => setVerForm({ ...verForm, itemType: e.target.value, itemId: "" })} className="border rounded-lg px-3 py-2 text-sm">
              <option value="RawMaterial">Raw Material</option>
              <option value="FinishedGood">Finished Good</option>
            </select>
            <select value={verForm.itemId} onChange={(e) => setVerForm({ ...verForm, itemId: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required>
              <option value="">Select Item*</option>
              {itemOptions(verForm.itemType).map((i) => <option key={i._id} value={i._id}>{i.itemCode} - {i.name}</option>)}
            </select>
            <input placeholder="Batch" value={verForm.batchNumber} onChange={(e) => setVerForm({ ...verForm, batchNumber: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" />
            <input type="number" min="0" step="any" placeholder="Physical Count*" value={verForm.physicalQty} onChange={(e) => setVerForm({ ...verForm, physicalQty: e.target.value })} className="border rounded-lg px-3 py-2 text-sm" required />
            <button type="submit" className="bg-gradient-to-r from-[#1d6ef5] to-[#0e57d5] text-white hover:brightness-110 shadow-sm px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">Create Verification</button>
          </form>

          <ErpDataTable
            columns={[
              { key: "verificationNumber", label: "Verification #" },
              { key: "warehouse", label: "Warehouse", render: (r) => r.warehouseId?.name || "-" },
              { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
              {
                key: "actions",
                label: "Action",
                sortable: false,
                render: (r) =>
                  r.status === "Draft" ? (
                    <button
                      onClick={() => setConfirmApproveId(r._id)}
                      className="bg-green-600 text-white px-3 py-1 rounded text-xs hover:bg-green-700"
                    >
                      Approve & Reconcile
                    </button>
                  ) : (
                    <span className="text-xs text-gray-400">Reconciled</span>
                  )
              }
            ]}
            data={verifications}
            loading={loading}
          />
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmApproveId)}
        title="Approve Physical Verification"
        message="This will adjust warehouse stock levels to match physical counts and record ledger entries. Continue?"
        confirmLabel="Approve"
        onConfirm={approveVerification}
        onCancel={() => setConfirmApproveId(null)}
      />
    </Layout>
  );
}
