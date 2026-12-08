import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  CalendarDays,
  ClipboardList,
  Wallet,
  FileText,
  User,
  LogOut,
  UserPlus,
  Calendar,
  Boxes,
  Warehouse,
  ArrowLeftRight,
  Truck,
  ShoppingCart,
  UserCheck,
  TrendingUp,
  Factory,
  PackageCheck,
  Landmark,
  BarChart3,
  X,
  ChevronDown,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen
} from "lucide-react";

// Ordered strictly by end-to-end business workflow:
// Dashboard -> Master Setup (Warehouses, Raw Materials, Suppliers) -> Procurement ->
// Manufacturing (Finished Goods & BOM, Production) -> Stock & Ledger ->
// Sales (Customers, Sales & Dispatch) -> Accounts & Reports
const ERP_CORE_MENU = [
  { name: "ERP Dashboard", path: "/erp/dashboard", icon: LayoutDashboard, roles: ["super_admin", "admin", "purchase_manager", "sales_manager", "store_manager", "production_manager", "accountant", "hr", "manager"] },
  { name: "Warehouses", path: "/erp/warehouses", icon: Warehouse, roles: ["super_admin", "admin", "store_manager"] },
  { name: "Raw Materials", path: "/erp/raw-materials", icon: Boxes, roles: ["super_admin", "admin", "store_manager", "purchase_manager", "production_manager", "sales_manager"] },
  { name: "Suppliers", path: "/erp/suppliers", icon: Truck, roles: ["super_admin", "admin", "purchase_manager", "accountant"] },
  { name: "Purchases", path: "/erp/purchase-orders", icon: ShoppingCart, roles: ["super_admin", "admin", "purchase_manager", "store_manager", "accountant"] },
  { name: "Finished Goods & BOM", path: "/erp/products", icon: PackageCheck, roles: ["super_admin", "admin", "production_manager", "sales_manager", "store_manager"] },
  { name: "Production", path: "/erp/production", icon: Factory, roles: ["super_admin", "admin", "production_manager", "store_manager"] },
  { name: "Stock & Ledger", path: "/erp/stock-movements", icon: ArrowLeftRight, roles: ["super_admin", "admin", "store_manager", "production_manager"] },
  { name: "Customers", path: "/erp/customers", icon: UserCheck, roles: ["super_admin", "admin", "sales_manager", "accountant"] },
  { name: "Sales & Dispatch", path: "/erp/sales-orders", icon: TrendingUp, roles: ["super_admin", "admin", "sales_manager", "store_manager", "accountant"] },
  { name: "Accounts & Finance", path: "/erp/accounts", icon: Landmark, roles: ["super_admin", "admin", "accountant"] },
  { name: "ERP Reports & P&L", path: "/erp/reports", icon: BarChart3, roles: ["super_admin", "admin", "accountant", "hr"] }
];

// Ordered by HR/Payroll workflow: Dashboard -> Create Staff -> Directory -> Holidays -> Attendance -> Leaves -> Payroll -> Reports
const PAYROLL_MENUS = {
  super_admin: [
    { name: "Payroll Dashboard", path: "/admin", icon: LayoutDashboard },
    { name: "Create User / Staff", path: "/admin/create-user", icon: UserPlus },
    { name: "Employees", path: "/admin/employees", icon: Users },
    { name: "Holidays", path: "/admin/holidays", icon: Calendar },
    { name: "Attendance", path: "/admin/attendance", icon: CalendarDays },
    { name: "Leaves", path: "/admin/leaves", icon: ClipboardList },
    { name: "Payroll", path: "/admin/payroll", icon: Wallet },
    { name: "Payroll Reports", path: "/admin/reports", icon: FileText }
  ],
  admin: [
    { name: "Payroll Dashboard", path: "/admin", icon: LayoutDashboard },
    { name: "Create Employee", path: "/admin/create-user", icon: UserPlus },
    { name: "Employees", path: "/admin/employees", icon: Users },
    { name: "Holidays", path: "/admin/holidays", icon: Calendar },
    { name: "Attendance", path: "/admin/attendance", icon: CalendarDays },
    { name: "Leaves", path: "/admin/leaves", icon: ClipboardList },
    { name: "Payroll", path: "/admin/payroll", icon: Wallet },
    { name: "Reports", path: "/admin/reports", icon: FileText }
  ],
  hr: [
    { name: "HR Dashboard", path: "/hr", icon: LayoutDashboard },
    { name: "Employees", path: "/hr/employees", icon: Users },
    { name: "Attendance", path: "/hr/attendance", icon: CalendarDays },
    { name: "Leave Approval", path: "/hr/leave-approval", icon: ClipboardList },
    { name: "Payroll", path: "/hr/payroll", icon: Wallet }
  ],
  manager: [
    { name: "Manager Dashboard", path: "/manager", icon: LayoutDashboard },
    { name: "Team Attendance", path: "/manager/attendance", icon: CalendarDays },
    { name: "Approvals", path: "/manager/approvals", icon: ClipboardList }
  ],
  employee: [
    { name: "Dashboard", path: "/employee", icon: LayoutDashboard },
    { name: "My Attendance", path: "/employee/attendance", icon: CalendarDays },
    { name: "Leave", path: "/employee/leave", icon: ClipboardList },
    { name: "Payslip", path: "/employee/payslip", icon: Wallet },
    { name: "Profile", path: "/employee/profile", icon: User }
  ]
};

export default function Sidebar({ open = false, onClose }) {
  const role = localStorage.getItem("role") || "employee";
  const location = useLocation();

  const [collapsed, setCollapsed] = useState(() => localStorage.getItem("sidebarCollapsed") === "true");
  const [erpOpen, setErpOpen] = useState(true);
  const [payrollOpen, setPayrollOpen] = useState(() => role === "employee");

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem("sidebarCollapsed", String(next));
      return next;
    });
  };

  const erpItems = ERP_CORE_MENU.filter((item) => item.roles.includes(role));
  const payrollItems = PAYROLL_MENUS[role] || [];

  const isActive = (path) => {
    if (path === `/${role}` || path === "/admin" || path === "/erp/dashboard") {
      return location.pathname === path;
    }
    return location.pathname.startsWith(path);
  };

  const renderLink = (item) => {
    const Icon = item.icon;
    const active = isActive(item.path);
    return (
      <Link
        key={item.path}
        to={item.path}
        title={collapsed ? item.name : undefined}
        onClick={() => onClose && onClose()}
        className={`flex items-center ${collapsed ? "justify-center px-2" : "gap-2.5 px-3"} h-9 rounded-xl text-[13px] transition-all ${active
            ? "bg-gradient-to-r from-[#1d6ef5] to-[#0e57d5] text-white font-semibold shadow-md shadow-blue-950/50"
            : "text-slate-200 hover:bg-white/10 hover:text-white font-medium"
          }`}
      >
        <Icon size={16} className={`shrink-0 ${active ? "text-white" : "text-blue-300/85"}`} />
        {!collapsed && <span className="truncate">{item.name}</span>}
      </Link>
    );
  };

  return (
    <>
      {open && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-[#000a1e]/40 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 ${collapsed ? "lg:w-16" : "lg:w-56"
          } w-56 bg-gradient-to-b from-[#091c42] via-[#0b204b] to-[#0a1d42] text-slate-200 border-r border-white/10 flex flex-col justify-between shrink-0 transform transition-all duration-200 ease-in-out lg:static lg:translate-x-0 lg:min-h-screen ${open ? "translate-x-0" : "-translate-x-full"
          }`}
      >
        <div className="overflow-y-auto flex-1">
          <div className={`px-3.5 h-16 border-b border-white/10 flex items-center ${collapsed ? "justify-center" : "justify-between"}`}>
            {!collapsed && (
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-full bg-white flex items-center justify-center p-1 shadow-sm shrink-0 overflow-hidden">
                  <img src="/pehal-logo.png" alt="Pehal" className="w-full h-full object-contain" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-bold text-white tracking-tight truncate leading-tight">
                    Pehal ERP
                  </h2>
                  <p className="text-[10px] text-blue-200/80 truncate">Build. Grow. Manage.</p>
                </div>
              </div>
            )}

            <button
              onClick={toggleCollapsed}
              className="hidden lg:inline-flex p-1.5 rounded-lg text-blue-200/80 hover:bg-white/10 hover:text-white transition"
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
            </button>

            {onClose && (
              <button
                onClick={onClose}
                className="lg:hidden p-1.5 rounded-lg text-blue-200/80 hover:bg-white/10"
                aria-label="Close menu"
              >
                <X size={16} />
              </button>
            )}
          </div>

          {erpItems.length > 0 && (
            <div className="px-2.5 pt-4">
              {!collapsed && (
                <button
                  type="button"
                  onClick={() => setErpOpen((o) => !o)}
                  className="w-full flex items-center justify-between px-2 mb-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-blue-200/60 hover:text-white"
                >
                  <span>ERP Workflow</span>
                  {erpOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                </button>
              )}
              {(collapsed || erpOpen) && (
                <nav className="space-y-0.5">{erpItems.map(renderLink)}</nav>
              )}
            </div>
          )}

          {payrollItems.length > 0 && (
            <div className="px-2.5 pt-4 pb-3 mt-3 border-t border-white/10">
              {!collapsed && (
                <button
                  type="button"
                  onClick={() => setPayrollOpen((o) => !o)}
                  className="w-full flex items-center justify-between px-2 mb-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-blue-200/60 hover:text-white"
                >
                  <span>Payroll &amp; HR</span>
                  {payrollOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                </button>
              )}
              {(collapsed || payrollOpen) && (
                <nav className="space-y-0.5">{payrollItems.map(renderLink)}</nav>
              )}
            </div>
          )}
        </div>

        <div className="p-3 border-t border-white/10 space-y-2.5">
          {!collapsed && (
            <div className="rounded-xl bg-gradient-to-br from-[#1d6ef5] to-[#0a3fa8] p-3 text-white shadow-md">
              <p className="text-xs font-bold leading-tight">Pehal ERP Suite</p>
              <p className="text-[10px] text-blue-100/90 mt-0.5 leading-snug">
                All modules synced &amp; ready for operations
              </p>
              <Link
                to="/erp/reports"
                className="mt-2 inline-flex items-center justify-center w-full py-1.5 rounded-lg bg-white/20 hover:bg-white/30 text-[11px] font-semibold transition"
              >
                View P&amp;L Reports →
              </Link>
            </div>
          )}

          <button
            onClick={() => {
              localStorage.clear();
              window.location.href = "/";
            }}
            title={collapsed ? "Logout" : undefined}
            className={`w-full flex items-center justify-center ${collapsed ? "px-2" : "gap-2 px-3"} h-9 rounded-xl text-xs font-semibold text-rose-200 bg-rose-500/15 hover:bg-rose-600 hover:text-white border border-rose-400/20 transition-colors`}
          >
            <LogOut size={15} />
            {!collapsed && <span>Logout</span>}
          </button>

          {!collapsed && (
            <p className="text-[10px] text-center text-blue-200/50">
              © {new Date().getFullYear()} Pehal Healthcare
            </p>
          )}
        </div>
      </aside>
    </>
  );
}
