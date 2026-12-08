import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Layout from "../../components/layout/Layout";
import API from "../../services/api";
import dayjs from "dayjs";
import { Users, UserCheck, CalendarOff, UserPlus, Wallet, CalendarDays, ClipboardList, Calendar, Zap, ArrowRight } from "lucide-react";

export default function AdminDashboard() {
  const [stats, setStats] = useState({});
  const [now, setNow] = useState(() => new Date());

  let user = {};
  try {
    user = JSON.parse(localStorage.getItem("user") || "{}");
  } catch {
    user = {};
  }
  const firstName = (user?.name || "Admin").split(" ")[0];

  useEffect(() => {
    API.get("/admin/dashboard").then((res) => setStats(res.data));
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);

  const cards = [
    {
      title: "Total Employees",
      value: stats.total || 0,
      sub: "Active Staff",
      bg: "bg-gradient-to-br from-[#e7f1ff] to-[#d6e6ff] border-blue-200/70",
      iconBg: "bg-[#1d6ef5] text-white",
      subCls: "text-blue-700",
      icon: Users
    },
    {
      title: "Present Today",
      value: stats.present || 0,
      sub: "Checked In",
      bg: "bg-gradient-to-br from-[#e4faef] to-[#d1f5e3] border-emerald-200/70",
      iconBg: "bg-[#10b981] text-white",
      subCls: "text-emerald-700",
      icon: UserCheck
    },
    {
      title: "On Leave Today",
      value: stats.leaves || 0,
      sub: "Approved",
      bg: "bg-gradient-to-br from-[#fff3e0] to-[#ffe7c2] border-amber-200/70",
      iconBg: "bg-[#f59e0b] text-white",
      subCls: "text-amber-700",
      icon: CalendarOff
    }
  ];

  const quickLinks = [
    { step: "1", title: "Create Employee", desc: "Add staff & assign roles", to: "/admin/create-user", icon: UserPlus, bg: "bg-[#eaf2ff] text-[#1d6ef5]" },
    { step: "2", title: "Attendance", desc: "Review daily check-ins", to: "/admin/attendance", icon: CalendarDays, bg: "bg-[#e7faef] text-[#10b981]" },
    { step: "3", title: "Leave Approvals", desc: "Manage pending requests", to: "/admin/leaves", icon: ClipboardList, bg: "bg-[#fff4e2] text-[#f59e0b]" },
    { step: "4", title: "Run Payroll", desc: "Generate & release salaries", to: "/admin/payroll", icon: Wallet, bg: "bg-[#f2ebff] text-[#8b5cf6]" }
  ];

  return (
    <Layout>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-5">
        <div className="lg:col-span-9 relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0e42b3] via-[#1b63e4] to-[#2c82f8] text-white p-5 shadow-md flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-white flex items-center justify-center p-1.5 shadow-md border-2 border-white/80 shrink-0 overflow-hidden">
              <img src="/pehal-logo.png" alt="Pehal Healthcare" className="w-full h-full object-contain" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight">Welcome Back, {firstName}!</h2>
              <p className="text-xs sm:text-sm text-blue-100 mt-0.5">Workforce attendance, leave approvals, and monthly salary processing.</p>
            </div>
          </div>
          <Link
            to="/admin/payroll"
            className="px-4 py-2 rounded-full bg-white text-[#1d6ef5] hover:bg-blue-50 text-xs font-bold shadow-sm transition"
          >
            Run Monthly Payroll
          </Link>
        </div>

        <div className="lg:col-span-3 rounded-2xl bg-white border border-slate-200/80 p-4 shadow-sm flex flex-col justify-between">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
            <Calendar size={15} className="text-[#1d6ef5]" />
            <span>{dayjs(now).format("dddd, D MMM YYYY")}</span>
          </div>
          <div className="flex items-center justify-between mt-3">
            <span className="text-2xl font-bold text-slate-900 tabular-nums">{dayjs(now).format("hh:mm A")}</span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold border border-emerald-200/70">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Office Hours
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
        {cards.map((c, i) => {
          const Icon = c.icon;
          return (
            <div key={i} className={`relative overflow-hidden rounded-2xl border p-4 shadow-sm flex items-center gap-3.5 ${c.bg}`}>
              <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 shadow-sm ${c.iconBg}`}>
                <Icon size={21} />
              </div>
              <div className="relative z-10">
                <p className="text-xs font-medium text-slate-600">{c.title}</p>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <h3 className="text-2xl font-extrabold text-slate-900 tabular-nums">{c.value}</h3>
                  <span className={`text-[11px] font-semibold ${c.subCls}`}>{c.sub}</span>
                </div>
              </div>
              <Icon size={54} className="absolute -right-2 -bottom-2 text-slate-900/[0.06] pointer-events-none" />
            </div>
          );
        })}
      </div>

      <div className="rounded-2xl bg-white border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="bg-[#0c2352] text-white px-5 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold">
            <Zap size={14} className="text-amber-400" />
            <span>Payroll Workflow &amp; Quick Actions</span>
          </div>
          <Link to="/admin/reports" className="text-[11px] text-blue-200 hover:text-white">Reports →</Link>
        </div>
        <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {quickLinks.map((q) => {
            const Icon = q.icon;
            return (
              <Link
                key={q.to}
                to={q.to}
                className="group p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 hover:bg-blue-50/50 hover:border-blue-300 transition flex items-start justify-between gap-2"
              >
                <div>
                  <div className={`w-9 h-9 rounded-xl inline-flex items-center justify-center mb-2.5 ${q.bg}`}>
                    <Icon size={17} />
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 group-hover:text-[#1d6ef5]">{q.title}</h4>
                  <p className="text-xs text-slate-500 mt-0.5">{q.desc}</p>
                </div>
                <ArrowRight size={14} className="text-slate-400 group-hover:text-[#1d6ef5] mt-1" />
              </Link>
            );
          })}
        </div>
      </div>
    </Layout>
  );
}
