import { useEffect, useMemo, useRef, useState } from "react";
import { Menu, Search, X, ArrowRight } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

const ALL_ROUTES = [
  { label: "ERP Dashboard", path: "/erp/dashboard", group: "ERP", roles: ["super_admin", "admin", "purchase_manager", "sales_manager", "store_manager", "production_manager", "accountant", "hr", "manager"] },
  { label: "Warehouses", path: "/erp/warehouses", group: "ERP", roles: ["super_admin", "admin", "store_manager"] },
  { label: "Raw Materials", path: "/erp/raw-materials", group: "ERP", roles: ["super_admin", "admin", "store_manager", "purchase_manager", "production_manager", "sales_manager"] },
  { label: "Suppliers", path: "/erp/suppliers", group: "ERP", roles: ["super_admin", "admin", "purchase_manager", "accountant"] },
  { label: "Purchases & GRN", path: "/erp/purchase-orders", group: "ERP", roles: ["super_admin", "admin", "purchase_manager", "store_manager", "accountant"] },
  { label: "Finished Goods & BOM", path: "/erp/products", group: "ERP", roles: ["super_admin", "admin", "production_manager", "sales_manager", "store_manager"] },
  { label: "Production Orders", path: "/erp/production", group: "ERP", roles: ["super_admin", "admin", "production_manager", "store_manager"] },
  { label: "Stock & Ledger", path: "/erp/stock-movements", group: "ERP", roles: ["super_admin", "admin", "store_manager", "production_manager"] },
  { label: "Customers", path: "/erp/customers", group: "ERP", roles: ["super_admin", "admin", "sales_manager", "accountant"] },
  { label: "Sales & Dispatch", path: "/erp/sales-orders", group: "ERP", roles: ["super_admin", "admin", "sales_manager", "store_manager", "accountant"] },
  { label: "Accounts & Finance", path: "/erp/accounts", group: "ERP", roles: ["super_admin", "admin", "accountant"] },
  { label: "ERP Reports & P&L", path: "/erp/reports", group: "ERP", roles: ["super_admin", "admin", "accountant", "hr"] },
  { label: "Payroll Dashboard", path: "/admin", group: "Payroll", roles: ["super_admin", "admin"] },
  { label: "Create User / Staff", path: "/admin/create-user", group: "Payroll", roles: ["super_admin", "admin"] },
  { label: "Employees", path: "/admin/employees", group: "Payroll", roles: ["super_admin", "admin"] },
  { label: "Holidays", path: "/admin/holidays", group: "Payroll", roles: ["super_admin", "admin"] },
  { label: "Attendance", path: "/admin/attendance", group: "Payroll", roles: ["super_admin", "admin"] },
  { label: "Leaves", path: "/admin/leaves", group: "Payroll", roles: ["super_admin", "admin"] },
  { label: "Monthly Payroll", path: "/admin/payroll", group: "Payroll", roles: ["super_admin", "admin"] },
  { label: "Payroll Reports", path: "/admin/reports", group: "Payroll", roles: ["super_admin", "admin"] },
  { label: "HR Dashboard", path: "/hr", group: "HR", roles: ["hr"] },
  { label: "Employees", path: "/hr/employees", group: "HR", roles: ["hr"] },
  { label: "Attendance", path: "/hr/attendance", group: "HR", roles: ["hr"] },
  { label: "Leave Approval", path: "/hr/leave-approval", group: "HR", roles: ["hr"] },
  { label: "Payroll", path: "/hr/payroll", group: "HR", roles: ["hr"] },
  { label: "Manager Dashboard", path: "/manager", group: "Manager", roles: ["manager"] },
  { label: "Team Attendance", path: "/manager/attendance", group: "Manager", roles: ["manager"] },
  { label: "Approvals", path: "/manager/approvals", group: "Manager", roles: ["manager"] },
  { label: "Employee Dashboard", path: "/employee", group: "Self Service", roles: ["employee"] },
  { label: "My Attendance", path: "/employee/attendance", group: "Self Service", roles: ["employee"] },
  { label: "Leave", path: "/employee/leave", group: "Self Service", roles: ["employee"] },
  { label: "Payslip", path: "/employee/payslip", group: "Self Service", roles: ["employee"] },
  { label: "Profile", path: "/employee/profile", group: "Self Service", roles: ["employee"] }
];

export default function Topbar({ onMenuClick }) {
  const role = localStorage.getItem("role") || "employee";
  const location = useLocation();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [openDrop, setOpenDrop] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef(null);

  let user = {};
  try {
    user = JSON.parse(localStorage.getItem("user") || "{}");
  } catch {
    user = {};
  }
  const displayName = user?.name || String(role || "User").replace(/_/g, " ");
  const initials =
    displayName
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join("") || "U";

  const roleRoutes = useMemo(
    () => ALL_ROUTES.filter((r) => r.roles.includes(role)),
    [role]
  );

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return roleRoutes.slice(0, 7);
    return roleRoutes
      .filter(
        (r) =>
          r.label.toLowerCase().includes(q) ||
          r.group.toLowerCase().includes(q) ||
          r.path.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [query, roleRoutes]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        setOpenDrop(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const goTo = (path) => {
    navigate(path);
    setQuery("");
    setOpenDrop(false);
    setActiveIdx(0);
    inputRef.current?.blur();
  };

  const handleKeyDown = (e) => {
    if (!openDrop || matches.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((i) => (i + 1) % matches.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((i) => (i - 1 + matches.length) % matches.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = matches[activeIdx] || matches[0];
      if (target) goTo(target.path);
    } else if (e.key === "Escape") {
      setOpenDrop(false);
      inputRef.current?.blur();
    }
  };

  return (
    <header className="h-16 bg-white border-b border-slate-200/80 px-4 sm:px-6 flex justify-between items-center gap-4 sticky top-0 z-30 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
      <div className="flex items-center gap-3 flex-1 min-w-0">
        {onMenuClick && (
          <button
            onClick={onMenuClick}
            className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 shrink-0"
            aria-label="Open menu"
          >
            <Menu size={17} />
          </button>
        )}

        {/* Working Quick-Jump Search Bar (Ctrl + K) */}
        <div className="relative flex-1 max-w-sm md:max-w-md">
          <div className="h-9 flex items-center gap-2 bg-slate-100/80 hover:bg-slate-100 border border-slate-200/80 focus-within:border-[#1d6ef5] focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-500/15 rounded-full px-3.5 transition-all">
            <Search size={14} className="text-slate-400 shrink-0" />
            <input
              ref={inputRef}
              value={query}
              onFocus={() => {
                setOpenDrop(true);
                setActiveIdx(0);
              }}
              onBlur={() => setTimeout(() => setOpenDrop(false), 160)}
              onChange={(e) => {
                setQuery(e.target.value);
                setOpenDrop(true);
                setActiveIdx(0);
              }}
              onKeyDown={handleKeyDown}
              placeholder="Search modules, pages..."
              className="bg-transparent border-0 shadow-none outline-none text-xs text-slate-800 placeholder:text-slate-400 w-full p-0"
            />
            {query ? (
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  setQuery("");
                  inputRef.current?.focus();
                }}
                className="text-slate-400 hover:text-slate-600 shrink-0"
                aria-label="Clear search"
              >
                <X size={13} />
              </button>
            ) : (
              <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 bg-white border border-slate-200 rounded shrink-0">
                Ctrl K
              </kbd>
            )}
          </div>

          {openDrop && (
            <div className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-2xl shadow-xl py-1.5 z-50 overflow-hidden">
              {matches.length === 0 ? (
                <div className="px-4 py-3 text-xs text-slate-400 text-center">
                  No matching module found
                </div>
              ) : (
                matches.map((m, idx) => (
                  <button
                    key={m.path}
                    type="button"
                    onMouseDown={() => goTo(m.path)}
                    onMouseEnter={() => setActiveIdx(idx)}
                    className={`w-full text-left px-3.5 py-2 text-xs flex items-center justify-between transition ${
                      idx === activeIdx
                        ? "bg-[#eef3fc] text-[#1d6ef5] font-semibold"
                        : location.pathname === m.path
                        ? "text-[#1d6ef5] font-medium"
                        : "text-slate-700"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="px-1.5 py-0.5 rounded bg-slate-100 text-[10px] font-semibold text-slate-500 shrink-0">
                        {m.group}
                      </span>
                      <span className="truncate">{m.label}</span>
                    </div>
                    <ArrowRight size={12} className="shrink-0 opacity-60" />
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <div className="flex items-center gap-2.5 pl-3 border-l border-slate-200">
          <div className="relative">
            <div className="w-9 h-9 bg-gradient-to-br from-[#1d6ef5] to-[#0e57d5] text-white rounded-full flex items-center justify-center text-xs font-bold shadow-sm">
              {initials}
            </div>
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white" />
          </div>
          <div className="text-left hidden sm:block">
            <p className="text-xs font-bold text-slate-900 leading-tight">{displayName}</p>
            <span className="text-[11px] capitalize font-medium text-slate-500">
              {String(role || "").replace(/_/g, " ")}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
