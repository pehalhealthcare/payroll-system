import { useEffect, useState } from "react";
import Layout from "../../components/layout/Layout";
import API from "../../services/api";
import toast from "react-hot-toast";

export default function Leaves() {
  const [data, setData] = useState([]);

  const fetch = () => {
    API.get("/admin/leaves")
      .then(res => setData(res.data))
      .catch(() => toast.error("Failed to load leaves"));
  };

  useEffect(() => {
    fetch();
  }, []);

  const update = async (id, status, currentStatus) => {
    // 🔥 Prevent invalid actions
    if (currentStatus !== "Pending") {
      return toast.error("Already processed");
    }

    try {
      await API.put(`/admin/leave/${id}`, { status });
      toast.success(`Leave ${status}`);
      fetch();
    } catch {
      toast.error("Action failed");
    }
  };

  return (
    <Layout>

      {/* Header */}
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-slate-800">
          Leave Requests
        </h2>
        <p className="text-sm text-gray-500">
          Manage employee leave approvals
        </p>
      </div>

      {/* TABLE CARD */}
      <div className="bg-white rounded-2xl shadow border overflow-hidden">

        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px]">

            {/* HEAD */}
            <thead className="bg-gray-50 text-gray-600 text-sm">
              <tr>
                <th className="p-4 text-left">Employee</th>
                <th>From</th>
                <th>To</th>
                <th>Status</th>
                <th className="text-center">Action</th>
              </tr>
            </thead>

            {/* BODY */}
            <tbody>
              {data.length === 0 ? (
                <tr>
                  <td colSpan="5" className="text-center py-10 text-gray-400">
                    No leave requests
                  </td>
                </tr>
              ) : (
                data.map((l, i) => (
                  <tr
                    key={l._id}
                    className={`border-t text-sm ${
                      i % 2 === 0 ? "bg-white" : "bg-gray-50"
                    }`}
                  >

                    {/* Employee */}
                    <td className="p-4 font-medium text-gray-800">
                      {l.employeeId?.name}
                    </td>

                    {/* Dates */}
                    <td>
                      {new Date(l.fromDate).toLocaleDateString()}
                    </td>

                    <td>
                      {new Date(l.toDate).toLocaleDateString()}
                    </td>

                    {/* STATUS */}
                    <td>
                      <span
                        className={`px-2 py-1 text-xs rounded-full font-medium ${
                          l.status === "Approved"
                            ? "bg-green-100 text-green-700"
                            : l.status === "Rejected"
                            ? "bg-red-100 text-red-700"
                            : "bg-yellow-100 text-yellow-700"
                        }`}
                      >
                        {l.status}
                      </span>
                    </td>

                    {/* ACTION */}
                    <td className="text-center space-x-2">

                      <button
                        disabled={l.status !== "Pending"}
                        onClick={() =>
                          update(l._id, "Approved", l.status)
                        }
                        className={`px-3 py-1 rounded-lg text-xs text-white ${
                          l.status !== "Pending"
                            ? "bg-gray-300 cursor-not-allowed"
                            : "bg-green-600 hover:bg-green-700"
                        }`}
                      >
                        Approve
                      </button>

                      <button
                        disabled={l.status !== "Pending"}
                        onClick={() =>
                          update(l._id, "Rejected", l.status)
                        }
                        className={`px-3 py-1 rounded-lg text-xs text-white ${
                          l.status !== "Pending"
                            ? "bg-gray-300 cursor-not-allowed"
                            : "bg-red-600 hover:bg-red-700"
                        }`}
                      >
                        Reject
                      </button>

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