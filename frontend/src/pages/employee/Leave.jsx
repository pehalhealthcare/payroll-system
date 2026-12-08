import { useEffect, useState } from "react";
import Layout from "../../components/layout/Layout";
import API from "../../services/api";
import { toast } from "react-hot-toast";

export default function Leave() {
  const [type, setType] = useState("CL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchLeaves = async () => {
    try {
      const res = await API.get("/leave");
      setHistory(res.data);
    } catch {
      toast.error("Failed to load leaves");
    }
  };

  useEffect(() => {
    fetchLeaves();
  }, []);

  // 🔥 VALIDATION + APPLY
  const applyLeave = async () => {
    if (!fromDate || !toDate) {
      return toast.error("Select dates");
    }

    if (new Date(fromDate) > new Date(toDate)) {
      return toast.error("Invalid date range");
    }

    try {
      setLoading(true);

      await API.post("/leave/apply", {
        type,
        fromDate,
        toDate,
      });

      toast.success("Leave applied successfully");

      setFromDate("");
      setToDate("");

      fetchLeaves();
    } catch (err) {
      toast.error(err.response?.data?.msg || "Error applying leave");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>

      {/* HEADER */}
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-slate-800">
          Leave Management
        </h2>
        <p className="text-sm text-gray-500">
          Apply and track your leaves
        </p>
      </div>

      {/* APPLY FORM */}
      <div className="bg-white border rounded-xl p-5 shadow-sm mb-6">

        <h3 className="text-md font-semibold mb-4">
          Apply Leave
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">

          {/* TYPE */}
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="border p-2 rounded-md text-sm"
          >
            <option value="CL">Casual Leave</option>
            <option value="SL">Sick Leave</option>
            <option value="PL">Paid Leave</option>
            <option value="LOP">Loss of Pay</option>
          </select>

          {/* FROM */}
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="border p-2 rounded-md text-sm"
          />

          {/* TO */}
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="border p-2 rounded-md text-sm"
          />

          {/* BUTTON */}
          <button
            onClick={applyLeave}
            disabled={loading}
            className={`rounded-md text-sm text-white ${
              loading
                ? "bg-gray-400"
                : "bg-blue-600 hover:bg-blue-700"
            }`}
          >
            {loading ? "Applying..." : "Apply Leave"}
          </button>

        </div>
      </div>

      {/* HISTORY */}
      <div className="bg-white border rounded-xl shadow-sm overflow-hidden">

        <div className="p-4 border-b font-semibold text-gray-700">
          Leave History
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">

            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="px-4 py-3 text-left">Type</th>
                <th className="px-4 py-3 text-left">From</th>
                <th className="px-4 py-3 text-left">To</th>
                <th className="px-4 py-3 text-left">Days</th>
                <th className="px-4 py-3 text-left">Status</th>
              </tr>
            </thead>

            <tbody>
              {history.length === 0 ? (
                <tr>
                  <td colSpan="5" className="text-center py-6 text-gray-400">
                    No leave records
                  </td>
                </tr>
              ) : (
                history.map((l, i) => {
                  const days =
                    (new Date(l.toDate) - new Date(l.fromDate)) /
                      (1000 * 60 * 60 * 24) +
                    1;

                  return (
                    <tr
                      key={l._id}
                      className={`border-t ${
                        i % 2 === 0 ? "bg-white" : "bg-gray-50"
                      }`}
                    >

                      <td className="px-4 py-3 font-medium">
                        {l.type}
                      </td>

                      <td className="px-4 py-3">
                        {new Date(l.fromDate).toLocaleDateString()}
                      </td>

                      <td className="px-4 py-3">
                        {new Date(l.toDate).toLocaleDateString()}
                      </td>

                      <td className="px-4 py-3">
                        {days}
                      </td>

                      <td className="px-4 py-3">
                        <StatusBadge status={l.status} />
                      </td>

                    </tr>
                  );
                })
              )}
            </tbody>

          </table>
        </div>
      </div>

    </Layout>
  );
}

/* 🔥 STATUS BADGE */
const StatusBadge = ({ status }) => {
  const styles = {
    Pending_Manager: "bg-yellow-100 text-yellow-700",
    Manager_Approved: "bg-blue-100 text-blue-700",
    HR_Approved: "bg-indigo-100 text-blue-700",
    Approved: "bg-green-100 text-green-700",
    Rejected: "bg-red-100 text-red-700",
  };

  return (
    <span className={`px-2 py-1 text-xs rounded ${styles[status] || "bg-gray-100"}`}>
      {status}
    </span>
  );
};