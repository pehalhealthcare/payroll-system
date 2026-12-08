import { useEffect, useState } from "react";
import Layout from "../../components/layout/Layout";
import API from "../../services/api";
import { toast } from "react-hot-toast";

export default function Approvals() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const res = await API.get("/manager/approvals");
      setData(res.data);
    } catch {
      toast.error("Failed to load approvals");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const update = async (id, status) => {
    try {
      await API.put(`/manager/approvals/${id}`, { status });
      toast.success(`Leave ${status}`);
      fetchData();
    } catch {
      toast.error("Update failed");
    }
  };

  const getStatusColor = (status) => {
    if (status === "Pending_Manager") return "bg-yellow-100 text-yellow-700";
    if (status === "Approved" || status === "Manager_Approved")
      return "bg-green-100 text-green-700";
    if (status === "Rejected") return "bg-red-100 text-red-700";
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex justify-center p-10">
          <div className="animate-spin h-8 w-8 border-4 border-blue-500 border-t-transparent rounded-full"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-slate-800">
          Leave Approvals
        </h2>
        <p className="text-sm text-gray-500">
          Manage your team's leave requests
        </p>
      </div>

      <div className="bg-white shadow rounded-xl overflow-x-auto border">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="bg-gray-50 text-gray-600 text-left">
            <tr>
              <th className="p-4">Employee</th>
              <th className="p-4">Leave Type</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-center">Action</th>
            </tr>
          </thead>

          <tbody>
            {data.length === 0 && (
              <tr>
                <td colSpan="4" className="text-center p-6 text-gray-400">
                  No requests found
                </td>
              </tr>
            )}

            {data.map((r) => (
              <tr
                key={r._id}
                className="border-t hover:bg-gray-50 transition"
              >
                <td className="p-4 font-medium">
                  {r.employeeId?.name || "N/A"}
                </td>

                <td className="p-4">{r.type}</td>

                <td className="p-4">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(
                      r.status
                    )}`}
                  >
                    {r.status}
                  </span>
                </td>

                <td className="p-4 text-center">
                  {r.status === "Pending_Manager" ? (
                    <div className="flex justify-center gap-2">
                      <button
                        onClick={() =>
                          update(r._id, "Manager_Approved")
                        }
                        className="bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded-lg text-xs"
                      >
                        Approve
                      </button>

                      <button
                        onClick={() =>
                          update(r._id, "Rejected")
                        }
                        className="bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded-lg text-xs"
                      >
                        Reject
                      </button>
                    </div>
                  ) : (
                    <span className="text-gray-400 text-xs">
                      No Action
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Layout>
  );
}