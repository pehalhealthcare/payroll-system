import { useEffect, useState } from "react";
import Layout from "../../components/layout/Layout";
import API from "../../services/api";

export default function HRAttendance() {
  const [data, setData] = useState([]);
  const [date, setDate] = useState("");

  const fetch = async () => {
    const res = await API.get(`/hr/attendance?date=${date}`);
    setData(res.data);
  };

  useEffect(() => {
    fetch();
  }, [date]);

  return (
    <Layout>
      <div className="flex justify-between mb-4">
        <h2 className="text-xl font-semibold">Attendance</h2>

        <input
          type="date"
          onChange={(e) => setDate(e.target.value)}
          className="border px-3 py-2 rounded"
        />
      </div>

      <div className="bg-white rounded shadow overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">

          <thead className="bg-gray-100">
            <tr>
              <th className="p-3 text-left">Employee</th>
              <th>Status</th>
              <th>Check In</th>
              <th>Check Out</th>
              <th>Hours</th>
            </tr>
          </thead>

          <tbody>
            {data.map((d) => (
              <tr key={d._id} className="border-t">
                <td className="p-3">{d.employeeId?.name}</td>
                <td>{d.status}</td>
                <td>{d.checkIn ? new Date(d.checkIn).toLocaleTimeString() : "-"}</td>
                <td>{d.checkOut ? new Date(d.checkOut).toLocaleTimeString() : "-"}</td>
                <td>{d.workingHours || 0}</td>
              </tr>
            ))}
          </tbody>

        </table>
      </div>
    </Layout>
  );
}