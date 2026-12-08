import { useEffect, useState } from "react";
import Layout from "../../components/layout/Layout";
import API from "../../services/api";
import dayjs from "dayjs";
import { Users, UserCheck, Clock, ClipboardList, Calendar } from "lucide-react";

export default function ManagerDashboard() {
  const [stats, setStats] = useState({});
  const [team, setTeam] = useState([]);
  const [approvals, setApprovals] = useState([]);
  const [filter, setFilter] = useState("all");
  const [filteredTeam, setFilteredTeam] = useState([]);

  useEffect(() => {
    API.get("/manager/dashboard")
      .then(res => setStats(res.data));

    API.get("/manager/team-summary")
      .then(res => setTeam(res.data));

    // 🔥 approvals fetch
    API.get("/manager/approvals")
      .then(res => setApprovals(res.data));
  }, []);

  // 🔥 FILTER LOGIC
  useEffect(() => {
    if (filter === "all") {
      setFilteredTeam(team);
    }
    else if (filter === "present") {
      setFilteredTeam(team.filter(t => t.status === "Present"));
    }
    else if (filter === "late") {
      setFilteredTeam(team.filter(t => t.status === "Late"));
    }
  }, [filter, team]);
const pendingCount = approvals.filter(
  a => a.status === "Pending_Manager"
).length;
  return (
    <Layout>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-5">
        <div className="lg:col-span-9 rounded-2xl bg-gradient-to-r from-[#0e42b3] via-[#1b63e4] to-[#2c82f8] text-white p-5 shadow-md flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-white flex items-center justify-center p-1.5 shadow-md border-2 border-white/80 shrink-0 overflow-hidden">
            <img src="/pehal-logo.png" alt="Pehal Healthcare" className="w-full h-full object-contain" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Manager Dashboard</h1>
            <p className="text-xs sm:text-sm text-blue-100 mt-0.5">Click any card below to filter team attendance or pending approvals.</p>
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

      {/* CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card title="Team Size" value={stats.total} onClick={() => setFilter("all")} icon={Users} bg="bg-gradient-to-br from-[#e7f1ff] to-[#d6e6ff] border-blue-200/70" iconBg="bg-[#1d6ef5] text-white" />
        <Card title="Present Today" value={stats.present} onClick={() => setFilter("present")} icon={UserCheck} bg="bg-gradient-to-br from-[#e4faef] to-[#d1f5e3] border-emerald-200/70" iconBg="bg-[#10b981] text-white" />
        <Card title="Late Today" value={stats.late} onClick={() => setFilter("late")} icon={Clock} bg="bg-gradient-to-br from-[#fff3e0] to-[#ffe7c2] border-amber-200/70" iconBg="bg-[#f59e0b] text-white" />
        <Card title="Pending Approvals" value={pendingCount} onClick={() => setFilter("approvals")} icon={ClipboardList} bg="bg-gradient-to-br from-[#f1e9ff] to-[#e4d5ff] border-purple-200/70" iconBg="bg-[#8b5cf6] text-white" />
      </div>

      {/* 🔥 CONDITION BASED UI */}
      {filter === "approvals" ? (
        <div className="bg-white rounded-xl shadow p-4 overflow-x-auto">
          <h2 className="text-lg font-semibold mb-4">
            Pending Approvals
          </h2>

          <table className="w-full min-w-[560px] text-center">
            <thead className="bg-gray-100">
              <tr>
                <th>Name</th>
                <th>Type</th>
                <th>From</th>
                <th>To</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {approvals.map((a, i) => (
                <tr key={i} className="border-t">
                  <td>{a.employeeId?.name}</td>
                  <td>{a.type}</td>
                  <td>{new Date(a.fromDate).toLocaleDateString()}</td>
                  <td>{new Date(a.toDate).toLocaleDateString()}</td>
                  <td className="text-yellow-600">{a.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow p-4 overflow-x-auto">
          <h2 className="text-lg font-semibold mb-4">
            {filter === "all" && "All Team"}
            {filter === "present" && "Present Today"}
            {filter === "late" && "Late Today"}
          </h2>

          <table className="w-full min-w-[600px] text-center">
            <thead className="bg-gray-100">
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Status</th>
                <th>Check In</th>
                <th>Check Out</th>
              </tr>
            </thead>

            <tbody>
              {filteredTeam.map((t, i) => (
                <tr key={i} className="border-t">
                  <td>{t.name}</td>
                  <td>{t.email}</td>

                  <td>
                    <span
                      className={
                        t.status === "Present"
                          ? "text-green-600"
                          : t.status === "Late"
                            ? "text-yellow-600"
                            : "text-red-600"
                      }
                    >
                      {t.status}
                    </span>
                  </td>

                  <td>
                    {t.checkIn
                      ? new Date(t.checkIn).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                        hour12: true
                      })
                      : "-"}
                  </td>

                  <td>
                    {t.checkOut
                      ? new Date(t.checkOut).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                        hour12: true
                      })
                      : "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Layout>
  );
}

const Card = ({ title, value, onClick, icon: Icon, bg, iconBg }) => (
  <div
    onClick={onClick}
    className={`relative overflow-hidden rounded-2xl border p-4 shadow-sm cursor-pointer hover:shadow-md transition flex items-center gap-3.5 ${bg}`}
  >
    {Icon && (
      <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 shadow-sm ${iconBg}`}>
        <Icon size={20} />
      </div>
    )}
    <div className="relative z-10">
      <span className="text-xs font-medium text-slate-600">{title}</span>
      <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 mt-0.5 tabular-nums">{value || 0}</h2>
    </div>
    {Icon && <Icon size={54} className="absolute -right-2 -bottom-2 text-slate-900/[0.06] pointer-events-none" />}
  </div>
);