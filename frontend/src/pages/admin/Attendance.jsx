import { useEffect, useState } from "react";
import Layout from "../../components/layout/Layout";
import API from "../../services/api";

export default function AdminAttendance() {
  const [data, setData] = useState([]);
  const [date, setDate] = useState("");
  const [selected, setSelected] = useState([]);

  const [editModal, setEditModal] = useState(null);
  const [editIn, setEditIn] = useState("");
  const [editOut, setEditOut] = useState("");

  const fetch = async () => {
    try {
      const res = await API.get(`/admin/attendance?date=${date}`);
      setData(res.data);
    } catch (err) {
      console.log(err);
    }
  };

  useEffect(() => {
    fetch();
  }, [date]);

  const pendingRecords = data.filter(
    (d) => d.correctionStatus === "Pending"
  );

  const approveCorrection = async (id) => {
    await API.put(`/admin/attendance/approve/${id}`);
    fetch();
  };

  const rejectCorrection = async (id) => {
    await API.put(`/admin/attendance/reject/${id}`);
    fetch();
  };

  const downloadAttendance = async () => {
    try {
      const res = await API.get(
        `/admin/attendance/download?date=${date || ""}`,
        {
          responseType: "blob",
        }
      );

      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");

      link.href = url;
      link.setAttribute("download", "attendance-report.csv");

      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.log(err);
      alert("Download failed");
    }
  };

  const bulkApprove = async () => {
    if (selected.length === 0) return alert("Select records first");

    if (!window.confirm(`Approve ${selected.length} records?`)) return;

    await API.post(`/admin/attendance/bulk-approve`, {
      ids: selected,
    });

    setSelected([]);
    fetch();
  };

  const toggleSelect = (id) => {
    setSelected((prev) =>
      prev.includes(id)
        ? prev.filter((i) => i !== id)
        : [...prev, id]
    );
  };

  const handleSelectAll = (checked) => {
    setSelected(
      checked ? pendingRecords.map((d) => d._id) : []
    );
  };

  const formatTime = (date) => {
    if (!date) return "--";

    return new Date(date).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  const openEdit = (row) => {
    setEditModal(row);

    setEditIn(
      row.checkIn
        ? new Date(row.checkIn).toISOString().slice(11, 16)
        : ""
    );

    setEditOut(
      row.checkOut
        ? new Date(row.checkOut).toISOString().slice(11, 16)
        : ""
    );
  };

  const saveEdit = async () => {
    await API.put(`/admin/attendance/edit/${editModal._id}`, {
      checkIn: editIn,
      checkOut: editOut,
    });

    setEditModal(null);
    fetch();
  };

  const getStatusColor = (status) => {
    if (status === "Present") return "bg-green-100 text-green-700";
    if (status === "Late") return "bg-yellow-100 text-yellow-700";
    if (status === "Absent") return "bg-red-100 text-red-700";
    return "bg-gray-100 text-gray-600";
  };

  return (
    <Layout>
      <div className="flex justify-between mb-6 flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-semibold text-gray-800">
            Attendance Management
          </h2>

          <p className="text-sm text-gray-500">
            {pendingRecords.length} pending correction requests
          </p>
        </div>

        <div className="flex gap-3 flex-wrap items-center">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="border px-3 py-2 rounded-lg text-sm"
          />

          <button
            onClick={downloadAttendance}
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm shadow"
          >
            Download
          </button>

          {selected.length > 0 && (
            <span className="text-sm text-gray-600">
              {selected.length} selected
            </span>
          )}

          <button
            onClick={bulkApprove}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm"
          >
            Bulk Approve
          </button>

          {selected.length > 0 && (
            <button
              onClick={() => setSelected([])}
              className="text-sm text-gray-500 underline"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      <div className="bg-white border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="p-4">
                  <input
                    type="checkbox"
                    onChange={(e) =>
                      handleSelectAll(e.target.checked)
                    }
                  />
                </th>
                <th className="text-left">Employee</th>
                <th>Date</th>
                <th>Check In</th>
                <th>Check Out</th>
                <th>Status</th>
                <th>Requested At</th>
                <th className="text-center">Actions</th>
              </tr>
            </thead>

            <tbody>
              {data.length === 0 && (
                <tr>
                  <td
                    colSpan="8"
                    className="text-center py-10 text-gray-400"
                  >
                    No attendance found
                  </td>
                </tr>
              )}

              {data.map((d) => (
                <tr
                  key={d._id}
                  className={`border-t ${
                    selected.includes(d._id)
                      ? "bg-blue-50"
                      : "hover:bg-gray-50"
                  }`}
                >
                  <td className="p-4">
                    <input
                      type="checkbox"
                      disabled={
                        d.correctionStatus !== "Pending"
                      }
                      checked={selected.includes(d._id)}
                      onChange={() => toggleSelect(d._id)}
                    />
                  </td>

                  <td className="font-medium">
                    {d.employeeId?.name || "N/A"}
                  </td>

                  <td>
                    {new Date(d.date).toLocaleDateString()}
                  </td>

                  <td>{formatTime(d.checkIn)}</td>

                  <td>{formatTime(d.checkOut)}</td>

                  <td>
                    <span
                      className={`px-2 py-1 text-xs rounded-full font-medium ${getStatusColor(
                        d.status
                      )}`}
                    >
                      {d.status}
                    </span>
                  </td>

                  <td>
                    {d.correctionRequestedAt
                      ? new Date(
                          d.correctionRequestedAt
                        ).toLocaleString()
                      : "--"}
                  </td>

                  <td className="text-center space-x-2">
                    <button
                      onClick={() => openEdit(d)}
                      className="bg-gray-800 text-white px-2 py-1 rounded text-xs"
                    >
                      Edit
                    </button>

                    {d.correctionStatus === "Pending" && (
                      <>
                        <button
                          onClick={() =>
                            approveCorrection(d._id)
                          }
                          className="bg-green-500 text-white px-2 py-1 rounded text-xs"
                        >
                          Approve
                        </button>

                        <button
                          onClick={() =>
                            rejectCorrection(d._id)
                          }
                          className="bg-red-500 text-white px-2 py-1 rounded text-xs"
                        >
                          Reject
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL */}
      {editModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center">
          <div className="bg-white p-6 rounded-xl w-96">
            <h2 className="mb-4 font-semibold">
              Edit Attendance
            </h2>

            <input
              type="time"
              value={editIn}
              onChange={(e) => setEditIn(e.target.value)}
              className="border p-2 w-full mb-3"
            />

            <input
              type="time"
              value={editOut}
              onChange={(e) => setEditOut(e.target.value)}
              className="border p-2 w-full mb-4"
            />

            <div className="flex justify-end gap-2">
              <button
                onClick={() => setEditModal(null)}
                className="border px-3 py-1 rounded"
              >
                Cancel
              </button>

              <button
                onClick={saveEdit}
                className="bg-gradient-to-r from-[#1d6ef5] to-[#0e57d5] text-white hover:brightness-110 shadow-sm px-4 py-2 rounded"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}