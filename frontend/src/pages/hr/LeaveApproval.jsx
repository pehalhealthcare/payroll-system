import { useEffect, useState } from "react";
import Layout from "../../components/layout/Layout";
import API from "../../services/api";
import { toast } from "react-hot-toast";

export default function LeaveApproval() {
  const [data, setData] = useState([]);
  const [loadingId, setLoadingId] = useState(null);

  const fetch = async () => {
    try {
      const res = await API.get("/hr/leaves");
      setData(res.data);
    } catch {
      toast.error("Failed to load data");
    }
  };

  useEffect(() => {
    fetch();
  }, []);

  // ✅ UPDATE STATUS
  const update = async (id, status) => {
    const confirmMsg =
      status === "HR_Approved"
        ? "Approve this leave?"
        : "Reject this leave?";

    if (!window.confirm(confirmMsg)) return;

    try {
      setLoadingId(id);

      await API.put(`/hr/leave/${id}`, { status });

      toast.success("Leave updated");
      fetch();

    } catch {
      toast.error("Error updating leave");
    } finally {
      setLoadingId(null);
    }
  };

  // 🎨 STATUS STYLE
  const getStatusStyle = (status) => {
    switch (status) {
      case "Pending":
      case "Pending_Manager":
        return "bg-yellow-100 text-yellow-700";
      case "Manager_Approved":
        return "bg-blue-100 text-blue-700";
      case "HR_Approved":
      case "Approved":
        return "bg-green-100 text-green-700";
      case "Rejected":
        return "bg-red-100 text-red-700";
      default:
        return "bg-gray-100 text-gray-600";
    }
  };

  return (
    <Layout>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold text-gray-800">
          Leave Approval
        </h2>

        <p className="text-sm text-gray-500">
          {data.length} total requests
        </p>
      </div>

      <div className="bg-white rounded-xl shadow overflow-hidden">

        <div className="overflow-x-auto">
          <table className="w-full text-sm">

            {/* HEADER */}
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="p-4 text-left">Employee</th>
                <th>Type</th>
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
                  <td colSpan="6" className="text-center py-8 text-gray-400">
                    No leave requests
                  </td>
                </tr>
              ) : (
                data.map((l) => (
                  <tr
                    key={l._id}
                    className="border-t hover:bg-gray-50 transition"
                  >

                    {/* NAME */}
                    <td className="p-4">
                      <div className="font-medium text-gray-800">
                        {l.employeeId?.name}
                      </div>
                    </td>

                    {/* TYPE */}
                    <td>{l.type}</td>

                    {/* DATES */}
                    <td>
                      {new Date(l.fromDate).toLocaleDateString()}
                    </td>
                    <td>
                      {new Date(l.toDate).toLocaleDateString()}
                    </td>

                    {/* STATUS */}
                    <td>
                      <span
                        className={`px-2 py-1 rounded text-xs font-medium ${getStatusStyle(
                          l.status
                        )}`}
                      >
                        {l.status}
                      </span>
                    </td>

                    {/* ACTION */}
                    <td className="text-center space-x-2">

                      {l.status === "Manager_Approved" && (
                        <>
                          <button
                            disabled={loadingId === l._id}
                            onClick={() =>
                              update(l._id, "HR_Approved")
                            }
                            className="bg-green-500 hover:bg-green-600 text-white px-3 py-1 rounded text-xs disabled:opacity-50"
                          >
                            Approve
                          </button>

                          <button
                            disabled={loadingId === l._id}
                            onClick={() =>
                              update(l._id, "Rejected")
                            }
                            className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded text-xs disabled:opacity-50"
                          >
                            Reject
                          </button>
                        </>
                      )}

                      {l.status !== "Manager_Approved" && (
                        <span className="text-gray-400 text-xs">
                          No action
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