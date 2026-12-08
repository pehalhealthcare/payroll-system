import { useEffect, useState } from "react";
import Layout from "../../components/layout/Layout";
import API from "../../services/api";
import MonthFilter from "../../components/MonthFilter";
import { toast } from "react-hot-toast";

export default function AdminPayroll() {
  const [data, setData] = useState([]);
  const [filter, setFilter] = useState({});
  const [loading, setLoading] = useState(false);

  // 🔥 FETCH
  const fetch = async () => {
    try {
      setLoading(true);
      const res = await API.get("/admin/payroll", { params: filter });
      setData(res.data);
    } catch {
      toast.error("Failed to load payroll");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetch();
  }, [filter]);

  // 🔥 GENERATE
  const generate = async () => {
    try {
      await API.post("/admin/payroll/generate-all", filter);
      toast.success("Payroll Generated");
      fetch();
    } catch {
      toast.error("Generation failed");
    }
  };

  // 🔥 APPROVE
  const approve = async () => {
    try {
      await API.put("/admin/payroll/approve");
      toast.success("Payroll Approved");
      fetch();
    } catch {
      toast.error("Approval failed");
    }
  };

  // 🔥 PAY
  const pay = async (id) => {
    try {
      await API.put(`/admin/payroll/pay/${id}`);
      toast.success("Salary Released");
      fetch();
    } catch {
      toast.error("Payment failed");
    }
  };

  return (
    <Layout>

      {/* 🔥 HEADER */}
      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">

        <div>
          <h2 className="text-lg font-semibold text-slate-800">
            Payroll Management
          </h2>
          <p className="text-sm text-gray-500">
            Generate, approve and release salaries
          </p>
        </div>

        <div className="flex flex-wrap gap-3 items-center">

          <MonthFilter onChange={setFilter} />

          <button
            onClick={generate}
            className="bg-black hover:bg-gray-800 text-white px-4 py-2 rounded-lg text-sm shadow"
          >
            Generate Payroll
          </button>

          <button
            onClick={approve}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm shadow"
          >
            Approve Payroll
          </button>

        </div>
      </div>

      {/* 🔥 STATS CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">

        <Card title="Total Employees" value={data.length} />
        <Card
          title="Approved"
          value={data.filter(d => d.status === "Admin_Approved").length}
        />
        <Card
          title="Paid"
          value={data.filter(d => d.status === "Paid").length}
        />

      </div>

      {/* 🔥 TABLE */}
      <div className="bg-white rounded-xl shadow border overflow-hidden">

        <div className="overflow-x-auto">

          <table className="w-full min-w-[700px] text-sm">

            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="px-4 py-3 text-left">Employee</th>
                <th className="px-4 py-3">Salary</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-center">Action</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="4" className="text-center py-10 text-gray-400">
                    Loading...
                  </td>
                </tr>
              ) : data.length === 0 ? (
                <tr>
                  <td colSpan="4" className="text-center py-10 text-gray-400">
                    No payroll data
                  </td>
                </tr>
              ) : (
                data.map((p, i) => (
                  <tr
                    key={p._id}
                    className={`border-t ${
                      i % 2 === 0 ? "bg-white" : "bg-gray-50"
                    }`}
                  >

                    {/* NAME */}
                    <td className="px-4 py-3 font-medium text-gray-800">
                      {p.employeeId?.name}
                    </td>

                    {/* SALARY */}
                    <td className="px-4 py-3 text-center font-semibold text-green-600">
                      ₹{p.netSalary}
                    </td>

                    {/* STATUS */}
                    <td className="px-4 py-3 text-center">
                      <StatusBadge status={p.status} />
                    </td>

                    {/* ACTION */}
                    <td className="px-4 py-3 text-center">

                      {p.status === "Admin_Approved" && (
                        <button
                          onClick={() => pay(p._id)}
                          className="bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded-lg text-xs shadow"
                        >
                          Release Salary
                        </button>
                      )}

                      {p.status === "Paid" && (
                        <span className="text-green-600 text-xs font-medium">
                          Paid
                        </span>
                      )}

                    </td>

                  </tr>
                ))
              )}
            </tbody>

          </table>
        </div>
      </div>

    </Layout>
  );
}

/* 🔥 CARD */
const Card = ({ title, value }) => (
  <div className="bg-white p-4 rounded-xl shadow border">
    <p className="text-sm text-gray-500">{title}</p>
    <h3 className="text-xl font-bold mt-1">{value}</h3>
  </div>
);

/* 🔥 STATUS BADGE */
const StatusBadge = ({ status }) => {
  const styles = {
    Draft: "bg-gray-100 text-gray-600",
    HR_Submitted: "bg-yellow-100 text-yellow-700",
    Admin_Approved: "bg-blue-100 text-blue-700",
    Paid: "bg-green-100 text-green-700"
  };

  return (
    <span className={`px-2 py-1 text-xs rounded ${styles[status]}`}>
      {status}
    </span>
  );
};