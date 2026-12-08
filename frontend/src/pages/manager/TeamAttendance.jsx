import { useEffect, useState } from "react";
import Layout from "../../components/layout/Layout";
import API from "../../services/api";

export default function TeamAttendance() {
  const [data, setData] = useState([]);

  useEffect(() => {
    API.get("/manager/attendance")
      .then(res => setData(res.data));
  }, []);

  return (
    <Layout>
      <h2 className="text-xl mb-4">Team Attendance</h2>

      <div className="overflow-x-auto">
        <table className="min-w-full bg-white border rounded-xl shadow-sm">

          <thead className="bg-gray-50 text-xs md:text-sm">
            <tr>
              <th className="p-3">Name</th>
              <th className="p-3">In</th>
              <th className="p-3">Out</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>

          <tbody>
            {data.map((d) => (
              <tr key={d._id} className="text-center border-t hover:bg-gray-50 text-sm">

                <td className="p-3">{d.employeeId?.name}</td>

                <td className="p-3">
                  {new Date(d.checkIn).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: true
                  })}
                </td>

                <td className="p-3">
                  {d.checkOut
                    ? new Date(d.checkOut).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                      hour12: true
                    })
                    : "--"}
                </td>

                <td className="p-3">
                  <span className={`px-2 py-1 rounded text-xs ${d.status === "Late"
                      ? "bg-yellow-100 text-yellow-700"
                      : "bg-green-100 text-green-700"
                    }`}>
                    {d.status}
                  </span>
                </td>

              </tr>
            ))}
          </tbody>

        </table>
      </div>
    </Layout>
  );
}