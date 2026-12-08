import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Layout from "../../components/layout/Layout";
import API from "../../services/api";
import dayjs from "dayjs";
import { CalendarCheck, CalendarOff, Wallet, Calendar } from "lucide-react";

export default function EmployeeDashboard() {
  const [stats, setStats] = useState({
    present: 0,
    leaves: 0,
    salary: 0
  });

  const [loading, setLoading] = useState(true);

  let user = {};
  try {
    user = JSON.parse(localStorage.getItem("user") || "{}");
  } catch {
    user = {};
  }
  const firstName = (user?.name || "Employee").split(" ")[0];

  const fetchStats = async () => {
    try {
      const res = await API.get("/dashboard/employee");
      setStats(res.data);
    } catch {
      console.log("Error loading dashboard");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const cards = [
    { title: "Days Present", value: stats.present || 0, bg: "bg-gradient-to-br from-[#e4faef] to-[#d1f5e3] border-emerald-200/70", iconBg: "bg-[#10b981] text-white", icon: CalendarCheck },
    { title: "Leaves Taken", value: stats.leaves || 0, bg: "bg-gradient-to-br from-[#fff3e0] to-[#ffe7c2] border-amber-200/70", iconBg: "bg-[#f59e0b] text-white", icon: CalendarOff },
    { title: "Monthly Salary", value: `₹${Number(stats.salary || 0).toLocaleString("en-IN")}`, bg: "bg-gradient-to-br from-[#e7f1ff] to-[#d6e6ff] border-blue-200/70", iconBg: "bg-[#1d6ef5] text-white", icon: Wallet }
  ];

  return (
    <Layout>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-5">
        <div className="lg:col-span-9 rounded-2xl bg-gradient-to-r from-[#0e42b3] via-[#1b63e4] to-[#2c82f8] text-white p-5 shadow-md flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-white flex items-center justify-center p-1.5 shadow-md border-2 border-white/80 shrink-0 overflow-hidden">
              <img src="/pehal-logo.png" alt="Pehal Healthcare" className="w-full h-full object-contain" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Welcome Back, {firstName}!</h1>
              <p className="text-xs sm:text-sm text-blue-100 mt-0.5">Summary of your attendance, leaves &amp; monthly salary.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/employee/attendance"
              className="px-3.5 py-2 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-semibold transition"
            >
              Punch In / Out
            </Link>
            <Link
              to="/employee/payslip"
              className="px-4 py-2 rounded-full bg-white text-[#1d6ef5] hover:bg-blue-50 text-xs font-bold shadow-sm transition"
            >
              View Payslip
            </Link>
          </div>
        </div>

        <div className="lg:col-span-3 rounded-2xl bg-white border border-slate-200/80 p-4 shadow-sm flex flex-col justify-between">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
            <Calendar size={15} className="text-[#1d6ef5]" />
            <span>{dayjs().format("dddd, D MMM YYYY")}</span>
          </div>
          <div className="flex items-center justify-between mt-3">
            <span className="text-2xl font-bold text-slate-900 tabular-nums">{dayjs().format("hh:mm A")}</span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold border border-emerald-200/70">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Office Hours
            </span>
          </div>
        </div>
      </div>

      {loading ? (
        <p className="text-xs text-slate-500">Loading...</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {cards.map((c, i) => {
            const Icon = c.icon;
            return (
              <div key={i} className={`relative overflow-hidden rounded-2xl border p-5 shadow-sm flex items-center gap-4 ${c.bg}`}>
                <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 shadow-sm ${c.iconBg}`}>
                  <Icon size={21} />
                </div>
                <div className="relative z-10">
                  <p className="text-xs font-medium text-slate-600">{c.title}</p>
                  <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 mt-0.5 tabular-nums">{c.value}</h2>
                </div>
                <Icon size={54} className="absolute -right-2 -bottom-2 text-slate-900/[0.06] pointer-events-none" />
              </div>
            );
          })}
        </div>
      )}
    </Layout>
  );
}
