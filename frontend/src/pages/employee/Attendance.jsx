import { useEffect, useState } from "react";
import API from "../../services/api";
import Layout from "../../components/layout/Layout";

export default function Attendance() {
  const [data, setData] = useState([]);
  const [today, setToday] = useState(null);

  // correction modal states
  const [selected, setSelected] = useState(null);
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");

  const fetchData = async () => {
    try {
      const res = await API.get("/attendance");
      setData(res.data);

      const todayRecord = res.data.find(d => {
  const dDate = new Date(d.date);
  const today = new Date();

  return (
    dDate.getDate() === today.getDate() &&
    dDate.getMonth() === today.getMonth() &&
    dDate.getFullYear() === today.getFullYear() &&
    d.status !== "Holiday"
  );
});

      setToday(todayRecord);
    } catch {
      alert("Error loading attendance");
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const punchIn = async () => {
    await API.post("/attendance/punch-in");
    fetchData();
  };

  const punchOut = async () => {
    await API.post("/attendance/punch-out");
    fetchData();
  };

  // open modal
  const openModal = (att) => {
    setSelected(att);
    setCheckIn("");
    setCheckOut("");
  };

  // submit correction request
  const submit = async () => {
    if (!checkIn || !checkOut) {
      alert("Please enter both times");
      return;
    }

    try {
      await API.put(`/attendance/correction-request/${selected._id}`, {
        checkIn,
        checkOut,
      });

      alert("Correction request sent!");
      setSelected(null);
      fetchData();

    } catch {
      alert("Failed to send request");
    }
  };

  return (
    <Layout>
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-slate-800">
          My Attendance
        </h2>
        <p className="text-sm text-gray-500">
          Track your daily work activity
        </p>
      </div>

      {/* STATUS CARD */}
      <div className="bg-white border rounded-xl p-5 mb-6 shadow-sm flex justify-between items-center">

        <div>
          <p className="text-sm text-gray-500">Today Status</p>
          <h3 className="text-lg font-semibold mt-1">
            {today ? today.status : "Not Marked"}
          </h3>

          {today && (
            <p className="text-sm text-gray-400 mt-1">
              In: {new Date(today.checkIn).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
                hour12: true
              })}
              {" | "}
              Out: {today.checkOut
                ? new Date(today.checkOut).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                  hour12: true
                })
                : "--"}
            </p>
          )}
        </div>

        <div className="flex gap-3">
          <button
            onClick={punchIn}
            disabled={today && !today.checkOut}
            className={`px-4 py-2 rounded-md text-sm font-medium border ${today && !today.checkOut
              ? "bg-gray-100 text-gray-400 cursor-not-allowed"
              : "bg-green-600 text-white"
              }`}
          >
            Punch In
          </button>

          <button
            onClick={punchOut}
            disabled={!today || today?.checkOut}
            className={`px-4 py-2 rounded-md text-sm font-medium border ${!today || today?.checkOut
              ? "bg-gray-100 text-gray-400 cursor-not-allowed"
              : "bg-red-600 text-white"
              }`}
          >
            Punch Out
          </button>
        </div>
      </div>

      {/* TABLE */}
      <div className="bg-white border rounded-xl shadow-sm overflow-x-auto">

        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-gray-50 text-gray-600">
            <tr>
              <th className="text-left px-4 py-3">Date</th>
              <th className="text-left px-4 py-3">Check In</th>
              <th className="text-left px-4 py-3">Check Out</th>
              <th className="text-left px-4 py-3">Status</th>
              <th className="text-left px-4 py-3">Hours</th>
              <th className="text-left px-4 py-3">Action</th>
            </tr>
          </thead>

          <tbody>
            {data.map((d, i) => (
              <tr key={d._id} className={`border-t ${i % 2 === 0 ? "bg-white" : "bg-gray-50"}`}>

                <td className="px-4 py-3">
                  {new Date(d.date).toLocaleDateString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: true
                  })}
                </td>

                <td className="px-4 py-3">
                  {d.checkIn ? new Date(d.checkIn).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: true
                  }) : "--"}
                </td>

                <td className="px-4 py-3">
                  {d.checkOut
                    ? new Date(d.checkOut).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                      hour12: true
                    })
                    : "--"}
                </td>

                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded text-xs font-medium ${d.status === "Present"
                    ? "bg-green-100 text-green-700"
                    : "bg-yellow-100 text-yellow-700"
                    }`}>
                    {d.status}
                  </span>
                </td>

                <td className="px-4 py-3 text-gray-600">
                  {d.workingHours || "--"}
                </td>

                <td className="px-4 py-3">
                  <button
                    disabled={d.correctionRequested}
                    onClick={() => openModal(d)}
                    className={`px-2 py-1 rounded text-xs ${d.correctionRequested
                        ? "bg-gray-200 text-gray-400"
                        : "bg-yellow-500 text-white"
                      }`}
                  >
                    Request Correction
                  </button>
                </td>

              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* MODAL */}
      {selected && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center">

          <div className="bg-white p-6 rounded-xl w-96">
            <h2 className="text-lg mb-4 font-semibold">
              Correction Request
            </h2>

            <input
              type="time"
              onChange={(e) => setCheckIn(e.target.value)}
              className="border p-2 w-full mb-2"
            />

            <input
              type="time"
              onChange={(e) => setCheckOut(e.target.value)}
              className="border p-2 w-full mb-2"
            />

            <div className="flex justify-end gap-2 mt-3">

              <button
                onClick={() => setSelected(null)}
                className="px-3 py-1 border rounded"
              >
                Cancel
              </button>

              <button
                onClick={submit}
                className="bg-gradient-to-r from-[#1d6ef5] to-[#0e57d5] text-white hover:brightness-110 shadow-sm px-4 py-2 rounded"
              >
                Submit
              </button>

            </div>

          </div>

        </div>
      )}

    </Layout>
  );
}