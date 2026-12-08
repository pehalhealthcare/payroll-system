import { Link, useLocation } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";

const ERP_STEPS = [
  { path: "/erp/warehouses", label: "Warehouses" },
  { path: "/erp/raw-materials", label: "Raw Materials" },
  { path: "/erp/suppliers", label: "Suppliers" },
  { path: "/erp/purchase-orders", label: "Purchases" },
  { path: "/erp/products", label: "FG & BOM" },
  { path: "/erp/production", label: "Production" },
  { path: "/erp/stock-movements", label: "Stock & Ledger" },
  { path: "/erp/customers", label: "Customers" },
  { path: "/erp/sales-orders", label: "Sales & Dispatch" },
  { path: "/erp/accounts", label: "Accounts" },
  { path: "/erp/reports", label: "Reports & P&L" }
];

export default function ErpWorkflowBar() {
  const { pathname } = useLocation();
  const idx = ERP_STEPS.findIndex((s) => pathname.startsWith(s.path));
  if (idx === -1) return null;

  const prev = idx > 0 ? ERP_STEPS[idx - 1] : null;
  const next = idx < ERP_STEPS.length - 1 ? ERP_STEPS[idx + 1] : null;

  return (
    <div className="mb-4 bg-white border border-slate-200/80 rounded-2xl shadow-sm px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-1.5 overflow-x-auto py-0.5">
        {ERP_STEPS.map((step, i) => {
          const isCurrent = i === idx;
          const isDone = i < idx;
          return (
            <Link
              key={step.path}
              to={step.path}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap transition ${
                isCurrent
                  ? "bg-gradient-to-r from-[#1d6ef5] to-[#0e57d5] text-white font-semibold shadow-sm"
                  : isDone
                  ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                  : "bg-[#eef3fc] text-slate-600 hover:bg-blue-100/70 hover:text-[#1d6ef5]"
              }`}
            >
              {isDone ? (
                <Check size={11} className="shrink-0" />
              ) : (
                <span className={`text-[10px] font-bold ${isCurrent ? "text-blue-100" : "text-slate-400"}`}>
                  {i + 1}.
                </span>
              )}
              <span>{step.label}</span>
            </Link>
          );
        })}
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {prev && (
          <Link
            to={prev.path}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-full border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
          >
            <ArrowLeft size={12} />
            <span>{prev.label}</span>
          </Link>
        )}
        {next && (
          <Link
            to={next.path}
            className="inline-flex items-center gap-1 px-3.5 py-1 rounded-full bg-gradient-to-r from-[#1d6ef5] to-[#0e57d5] hover:brightness-110 text-xs font-semibold text-white shadow-sm transition"
          >
            <span>Next: {next.label}</span>
            <ArrowRight size={12} />
          </Link>
        )}
      </div>
    </div>
  );
}
