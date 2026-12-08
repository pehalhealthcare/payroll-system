import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Layout from "../../components/layout/Layout";
import API from "../../services/api";
import dayjs from "dayjs";
import {
  Boxes,
  PackageCheck,
  TrendingUp,
  AlertTriangle,
  Landmark,
  ShoppingCart,
  Factory,
  Warehouse,
  Users,
  Wallet,
  Calendar,
  Zap,
  Trophy,
  IndianRupee
} from "lucide-react";

const fmt = (n) => `₹${Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

export default function ErpDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [now, setNow] = useState(() => new Date());

  let user = {};
  try {
    user = JSON.parse(localStorage.getItem("user") || "{}");
  } catch {
    user = {};
  }
  const firstName = (user?.name || "Admin").split(" ")[0];

  const fetchDashboard = () =>
    API.get("/erp/dashboard")
      .then((res) => {
        setData(res.data);
        setError("");
      })
      .catch((err) => setError(err?.response?.data?.msg || "Failed to load ERP dashboard"))
      .finally(() => setLoading(false));

  const loadDashboard = () => {
    setLoading(true);
    setError("");
    fetchDashboard();
  };

  useEffect(() => {
    fetchDashboard();
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);

  if (loading) {
    return (
      <Layout>
        <div className="p-8 text-center text-sm text-slate-500">Loading ERP Dashboard...</div>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout>
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-center">
          <p className="text-rose-700 text-sm font-medium">{error}</p>
          <button onClick={loadDashboard} className="mt-3 bg-rose-600 text-white px-4 py-2 rounded-xl text-xs font-semibold hover:bg-rose-700">
            Retry
          </button>
        </div>
      </Layout>
    );
  }

  const inv = data?.inventory || {};
  const ops = data?.operations || {};
  const fin = data?.financials || {};
  const alerts = data?.lowStockAlerts || [];

  const kpiCards = [
    {
      label: "Raw Material Stock",
      value: `${inv.rawMaterialStockQty || 0}`,
      sub: `${fmt(inv.rawMaterialStockValue)}`,
      bg: "bg-gradient-to-br from-[#e7f1ff] to-[#d6e6ff] border-blue-200/70",
      iconBg: "bg-[#1d6ef5] text-white",
      subCls: "text-blue-700",
      icon: Boxes
    },
    {
      label: "Finished Goods",
      value: `${inv.finishedGoodsStockQty || 0}`,
      sub: `${fmt(inv.finishedGoodsStockValue)}`,
      bg: "bg-gradient-to-br from-[#e4faef] to-[#d1f5e3] border-emerald-200/70",
      iconBg: "bg-[#10b981] text-white",
      subCls: "text-emerald-700",
      icon: PackageCheck
    },
    {
      label: "Total Sales",
      value: fmt(fin.totalSalesValue),
      sub: `${ops.pendingSOs || 0} Open`,
      bg: "bg-gradient-to-br from-[#fff3e0] to-[#ffe7c2] border-amber-200/70",
      iconBg: "bg-[#f59e0b] text-white",
      subCls: "text-amber-700",
      icon: TrendingUp
    },
    {
      label: (fin.monthlyNetProfit || 0) >= 0 ? "Monthly Net Profit" : "Monthly Net Loss",
      value: fmt(Math.abs(fin.monthlyNetProfit || 0)),
      sub: `Rev: ${fmt(fin.monthlyRevenue)}`,
      bg: "bg-gradient-to-br from-[#f1e9ff] to-[#e4d5ff] border-purple-200/70",
      iconBg: "bg-[#8b5cf6] text-white",
      subCls: (fin.monthlyNetProfit || 0) >= 0 ? "text-emerald-700" : "text-rose-700",
      icon: Landmark
    }
  ];

  const quickActions = [
    { label: "Warehouses", to: "/erp/warehouses", icon: Warehouse, bg: "bg-[#eaf2ff] text-[#1d6ef5]" },
    { label: "Raw Materials", to: "/erp/raw-materials", icon: Boxes, bg: "bg-[#e7faef] text-[#10b981]" },
    { label: "Purchases", to: "/erp/purchase-orders", icon: ShoppingCart, bg: "bg-[#fff4e2] text-[#f59e0b]" },
    { label: "Production", to: "/erp/production", icon: Factory, bg: "bg-[#f2ebff] text-[#8b5cf6]" },
    { label: "Sales Orders", to: "/erp/sales-orders", icon: TrendingUp, bg: "bg-[#e5f8fb] text-[#0891b2]" },
    { label: "Accounts", to: "/erp/accounts", icon: Wallet, bg: "bg-[#ffebf1] text-[#e11d48]" }
  ];

  // 4-segment donut matching BG HRMS image
  const rmVal = inv.rawMaterialStockValue || 0;
  const fgVal = inv.finishedGoodsStockValue || 0;
  const payVal = fin.totalPayables || 0;
  const recVal = fin.totalReceivables || 0;
  const donutTotal = rmVal + fgVal + payVal + recVal;
  const p1 = donutTotal > 0 ? Math.round((rmVal / donutTotal) * 100) : 35;
  const p2 = donutTotal > 0 ? p1 + Math.round((fgVal / donutTotal) * 100) : 60;
  const p3 = donutTotal > 0 ? p2 + Math.round((payVal / donutTotal) * 100) : 80;

  const workflowNext = [
    { step: "01", tag: "STEP", title: "Warehouses & Materials", sub: `${ops.totalWarehouses || 0} Active Stores`, to: "/erp/warehouses", iconBg: "bg-blue-100 text-[#1d6ef5]", icon: Warehouse },
    { step: "02", tag: "STEP", title: "Purchase & Production", sub: `${ops.pendingPOs || 0} POs • ${ops.productionInProgress || 0} Prod`, to: "/erp/purchase-orders", iconBg: "bg-purple-100 text-[#8b5cf6]", icon: Factory },
    { step: "03", tag: "STEP", title: "Sales & Accounts", sub: `${ops.pendingSOs || 0} Open Sales Orders`, to: "/erp/sales-orders", iconBg: "bg-emerald-100 text-[#10b981]", icon: TrendingUp }
  ];

  return (
    <Layout>
      {/* ROW 1: ROYAL BLUE WELCOME BANNER + LIVE DATE/TIME CARD */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-4">
        <div className="lg:col-span-9 relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0a3ca8] via-[#1b63e4] to-[#2e85fa] text-white p-5 shadow-md flex flex-wrap items-center justify-between gap-4">
          <div className="absolute -right-8 -top-10 w-56 h-56 rounded-full bg-white/10 blur-xl pointer-events-none" />
          <div className="absolute right-24 -bottom-14 w-48 h-48 rounded-full bg-sky-300/15 blur-xl pointer-events-none" />
          <div className="flex items-center gap-4 relative z-10">
            <div className="w-14 h-14 rounded-full bg-white flex items-center justify-center p-1.5 shadow-md border-2 border-white/90 shrink-0 overflow-hidden">
              <img src="/pehal-logo.png" alt="Pehal Healthcare" className="w-full h-full object-contain" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
                Welcome Back, {firstName}!
              </h2>
              <p className="text-xs sm:text-sm text-blue-100 mt-0.5">
                Keep up the great work. You&apos;re doing amazing today.
              </p>
            </div>
          </div>

          <div className="hidden sm:block text-right relative z-10 pr-2">
            <p className="text-sm italic font-semibold text-white">“Dream Big,</p>
            <p className="text-sm italic font-semibold text-blue-100">Achieve Bigger”</p>
          </div>
        </div>

        <div className="lg:col-span-3 rounded-2xl bg-white border border-slate-200/80 p-4 shadow-sm flex flex-col justify-between">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
            <span className="p-1.5 rounded-lg bg-blue-50 text-[#1d6ef5]">
              <Calendar size={14} />
            </span>
            <span>{dayjs(now).format("dddd, D MMM YYYY")}</span>
          </div>
          <div className="flex items-center justify-between mt-3">
            <span className="text-2xl font-bold text-slate-900 tabular-nums">
              {dayjs(now).format("hh:mm A")}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold border border-emerald-200/70">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Office Hours
            </span>
          </div>
        </div>
      </div>

      {/* ROW 2: 4 PASTEL KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        {kpiCards.map((k, i) => {
          const Icon = k.icon;
          return (
            <div
              key={i}
              className={`relative overflow-hidden rounded-2xl border p-4 shadow-sm hover:shadow-md transition flex items-center gap-3.5 ${k.bg}`}
            >
              <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 shadow-sm ${k.iconBg}`}>
                <Icon size={21} />
              </div>
              <div className="min-w-0 relative z-10">
                <p className="text-xs font-medium text-slate-600 truncate">{k.label}</p>
                <div className="flex items-baseline gap-2 mt-0.5 flex-wrap">
                  <h3 className="text-xl font-extrabold text-slate-900 tabular-nums">{k.value}</h3>
                  <span className={`text-[11px] font-semibold ${k.subCls}`}>{k.sub}</span>
                </div>
              </div>
              <Icon size={54} className="absolute -right-2 -bottom-2 text-slate-900/[0.06] pointer-events-none" />
            </div>
          );
        })}
      </div>

      {/* ROW 3: FINANCIAL OVERVIEW + 4-COLOR DONUT + 3x2 QUICK ACTIONS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-4">
        {/* Left 5 cols */}
        <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200/80 p-4 sm:p-5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <TrendingUp size={16} className="text-[#1d6ef5]" />
              <h3 className="text-sm font-bold text-slate-900">Financial Overview</h3>
            </div>
            <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
              This Month
            </span>
          </div>

          <div className="flex items-center justify-center gap-5 text-[11px] font-semibold text-slate-600 mb-2">
            <span className="inline-flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-full bg-[#1d6ef5] inline-block" /> Revenue</span>
            <span className="inline-flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-full bg-[#ef4444] inline-block" /> Expenses</span>
          </div>

          <div className="rounded-xl bg-gradient-to-b from-[#f4f8ff] to-white border border-blue-100/70 p-3">
            <svg viewBox="0 0 380 120" className="w-full h-28 overflow-visible">
              <defs>
                <linearGradient id="revArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1d6ef5" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#1d6ef5" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              <line x1="28" y1="20" x2="355" y2="20" stroke="#e2e8f0" strokeDasharray="3 3" />
              <line x1="28" y1="50" x2="355" y2="50" stroke="#e2e8f0" strokeDasharray="3 3" />
              <line x1="28" y1="80" x2="355" y2="80" stroke="#e2e8f0" strokeDasharray="3 3" />
              <line x1="28" y1="105" x2="355" y2="105" stroke="#cbd5e1" />

              <text x="0" y="23" fontSize="9" fill="#64748b">100%</text>
              <text x="4" y="53" fontSize="9" fill="#64748b">60%</text>
              <text x="4" y="83" fontSize="9" fill="#64748b">30%</text>
              <text x="12" y="108" fontSize="9" fill="#64748b">0</text>

              <path d="M32,68 C80,58 125,46 175,54 C225,62 270,30 345,35 L345,105 L32,105 Z" fill="url(#revArea)" />
              <path d="M32,68 C80,58 125,46 175,54 C225,62 270,30 345,35" fill="none" stroke="#1d6ef5" strokeWidth="2.5" />
              {[
                [32, 68], [92, 54], [150, 50], [210, 55], [275, 36], [345, 35]
              ].map(([cx, cy], idx) => (
                <circle key={idx} cx={cx} cy={cy} r="3.2" fill="#1d6ef5" stroke="#fff" strokeWidth="1.4" />
              ))}

              <path d="M32,92 C100,87 170,84 240,89 C290,92 320,82 345,84" fill="none" stroke="#ef4444" strokeWidth="2" />
              {[
                [32, 92], [115, 87], [195, 86], [275, 89], [345, 84]
              ].map(([cx, cy], idx) => (
                <circle key={idx} cx={cx} cy={cy} r="3" fill="#ef4444" stroke="#fff" strokeWidth="1.4" />
              ))}

              <rect x="334" y="16" width="44" height="17" rx="6" fill="#1d6ef5" />
              <text x="356" y="27.5" fontSize="8.5" fontWeight="700" fill="#fff" textAnchor="middle">Rev</text>

              <rect x="334" y="70" width="44" height="17" rx="6" fill="#ef4444" />
              <text x="356" y="81.5" fontSize="8.5" fontWeight="700" fill="#fff" textAnchor="middle">Exp</text>
            </svg>
          </div>
        </div>

        {/* Middle 4 cols: 4-Color Donut */}
        <div className="lg:col-span-4 rounded-2xl bg-white border border-slate-200/80 p-4 sm:p-5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-slate-900">Portfolio Statistics</h3>
            <Link to="/erp/stock-movements" className="text-xs font-semibold text-[#1d6ef5] hover:underline">
              Ledger →
            </Link>
          </div>

          <div className="flex items-center gap-4 my-auto">
            <div
              className="w-32 h-32 rounded-full grid place-items-center shrink-0"
              style={{
                background: `conic-gradient(#1d6ef5 0 ${p1}%, #10b981 ${p1}% ${p2}%, #f59e0b ${p2}% ${p3}%, #8b5cf6 ${p3}% 100%)`
              }}
            >
              <div className="w-16 h-16 bg-white rounded-full grid place-items-center text-center shadow-xs">
                <span className="text-sm font-extrabold text-slate-900 leading-tight">
                  {(inv.rawMaterialCount || 0) + (inv.finishedGoodsCount || 0)}
                  <small className="block text-[9.5px] font-medium text-slate-500">SKUs</small>
                </span>
              </div>
            </div>

            <div className="flex-1 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-600">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#1d6ef5]" />
                  Raw Mat.
                </span>
                <span className="font-bold text-slate-900 tabular-nums">{fmt(rmVal)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-600">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#10b981]" />
                  Finished
                </span>
                <span className="font-bold text-slate-900 tabular-nums">{fmt(fgVal)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-600">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#f59e0b]" />
                  Payables
                </span>
                <span className="font-bold text-slate-900 tabular-nums">{fmt(payVal)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-600">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#8b5cf6]" />
                  Receivable
                </span>
                <span className="font-bold text-slate-900 tabular-nums">{fmt(recVal)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right 3 cols: Dark-Header 3x2 Quick Actions */}
        <div className="lg:col-span-3 rounded-2xl bg-white border border-slate-200/80 shadow-sm overflow-hidden flex flex-col">
          <div className="bg-[#0c2352] text-white px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-bold">
              <Zap size={14} className="text-amber-400" />
              <span>Quick Actions</span>
            </div>
            <Link to="/erp/reports" className="text-[11px] text-blue-200 hover:text-white">
              View All →
            </Link>
          </div>

          <div className="p-3 grid grid-cols-2 sm:grid-cols-3 gap-2 flex-1">
            {quickActions.map((q) => {
              const Icon = q.icon;
              return (
                <Link
                  key={q.to}
                  to={q.to}
                  className={`rounded-xl p-2.5 flex flex-col items-center justify-center text-center gap-1.5 hover:scale-[1.03] transition ${q.bg}`}
                >
                  <Icon size={17} />
                  <span className="text-[10.5px] font-semibold leading-tight">{q.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* ROW 4: 4-CARD BOTTOM ROW (Summary + Low Stock + Workflow + Together We Grow) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4">
        {/* Card 1: Payroll & Trading Summary (4 cols) */}
        <div className="lg:col-span-4 rounded-2xl bg-white border border-slate-200/80 p-4 sm:p-5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-1.5">
              <IndianRupee size={15} className="text-[#1d6ef5]" />
              <h3 className="text-sm font-bold text-slate-900">Financial Summary</h3>
            </div>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium">
              This Month
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              <h4 className="text-xl font-extrabold text-slate-900 tabular-nums">{fmt(fin.monthlyRevenue)}</h4>
              <p className="text-[11px] text-slate-500">Monthly Revenue</p>
              <span className="inline-block mt-2 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10.5px] font-semibold">
                Payroll: {fmt(fin.monthlyPayrollExpense)}
              </span>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-blue-50 text-[#1d6ef5] inline-flex items-center justify-center"><ShoppingCart size={12} /></span>
                <div>
                  <strong className="block text-slate-900 leading-none tabular-nums">{fmt(fin.totalPurchaseValue)}</strong>
                  <span className="text-[10px] text-slate-500">Purchases</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-purple-50 text-[#8b5cf6] inline-flex items-center justify-center"><Users size={12} /></span>
                <div>
                  <strong className="block text-slate-900 leading-none">{ops.totalEmployees || 0}</strong>
                  <span className="text-[10px] text-slate-500">Employees</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-amber-50 text-[#f59e0b] inline-flex items-center justify-center"><Warehouse size={12} /></span>
                <div>
                  <strong className="block text-slate-900 leading-none">{ops.totalWarehouses || 0}</strong>
                  <span className="text-[10px] text-slate-500">Warehouses</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Card 2: Low-Stock Alerts (3 cols) */}
        <div className="lg:col-span-3 rounded-2xl bg-white border border-slate-200/80 p-4 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-1.5">
              <AlertTriangle size={15} className="text-amber-500" />
              <h3 className="text-sm font-bold text-slate-900">Stock Alerts</h3>
            </div>
            <Link to="/erp/raw-materials" className="text-[11px] font-semibold text-[#1d6ef5] hover:underline">
              View All →
            </Link>
          </div>

          {alerts.length === 0 ? (
            <p className="text-xs text-slate-500 py-4 text-center my-auto">All items above minimum stock.</p>
          ) : (
            <div className="space-y-2.5">
              {alerts.slice(0, 4).map((a) => (
                <div key={a._id} className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-800 truncate">{a.name}</p>
                      <span className="text-[10px] text-slate-400">{a.itemCode}</span>
                    </div>
                  </div>
                  <span className="font-bold text-rose-600 shrink-0 tabular-nums">{a.currentStock} {a.unit}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Card 3: ERP Workflow Steps (3 cols) */}
        <div className="lg:col-span-3 rounded-2xl bg-white border border-slate-200/80 p-4 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-slate-900">ERP Workflow</h3>
            <Link to="/erp/warehouses" className="text-[11px] font-semibold text-[#1d6ef5] hover:underline">
              Start →
            </Link>
          </div>
          <div className="space-y-2.5">
            {workflowNext.map((w) => {
              const Icon = w.icon;
              return (
                <Link key={w.step} to={w.to} className="flex items-center gap-2.5 group">
                  <div className="w-9 h-9 rounded-lg bg-slate-100 text-center flex flex-col items-center justify-center shrink-0">
                    <span className="text-[11px] font-extrabold text-slate-800 leading-none">{w.step}</span>
                    <span className="text-[8px] font-semibold text-slate-500">{w.tag}</span>
                  </div>
                  <span className={`w-7 h-7 rounded-full inline-flex items-center justify-center shrink-0 ${w.iconBg}`}>
                    <Icon size={13} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-800 group-hover:text-[#1d6ef5] truncate">{w.title}</p>
                    <p className="text-[10px] text-slate-500 truncate">{w.sub}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Card 4: Together We Grow (2 cols) */}
        <div className="lg:col-span-2 rounded-2xl bg-gradient-to-br from-[#0e42b3] via-[#123c9c] to-[#0a2363] text-white p-4 shadow-md flex flex-col items-center justify-center text-center">
          <div className="w-12 h-12 rounded-full bg-white/15 border border-white/25 flex items-center justify-center mb-2.5 text-amber-300">
            <Trophy size={22} />
          </div>
          <h4 className="text-base font-extrabold leading-snug">
            Together
            <br />
            We Grow
          </h4>
          <p className="text-[10.5px] text-blue-100/80 mt-1.5">Pehal Healthcare</p>
        </div>
      </div>
    </Layout>
  );
}
