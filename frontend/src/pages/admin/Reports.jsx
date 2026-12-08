import { useEffect, useState } from "react";
import Layout from "../../components/layout/Layout";
import API from "../../services/api";

export default function Reports() {
  const [data, setData] = useState([]);

  const fetch = async () => {
    const res = await API.get("/admin/reports/salary");
    setData(res.data);
  };

  useEffect(() => {
    fetch();
  }, []);

const downloadCSV = async () => {
  try {
    const res = await API.get(
      "/admin/reports/salary/download",
      {
        responseType: "blob", // 🔥 important
      }
    );

    const url = window.URL.createObjectURL(new Blob([res.data]));
    const link = document.createElement("a");

    link.href = url;
    link.setAttribute("download", "salary-report.csv");

    document.body.appendChild(link);
    link.click();
    link.remove();

  } catch (err) {
    console.log(err);
    alert("Download failed");
  }
};

  return (
    <Layout>
      <div className="flex justify-between items-center mb-4">

        <h2 className="text-xl font-semibold">
          Salary Report
        </h2>

        <button
          onClick={downloadCSV}
          className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm"
        >
          Download
        </button>

      </div>

      <div className="bg-white rounded-xl shadow overflow-x-auto">

        <table className="w-full min-w-[500px]">

          <thead className="bg-gray-50 text-sm text-gray-600">
            <tr>
              <th className="p-3 text-left">Employee</th>
              <th className="text-left">Salary</th>
              <th className="text-left">Status</th>
            </tr>
          </thead>

          <tbody>
            {data.length === 0 ? (
              <tr>
                <td colSpan="3" className="text-center py-10 text-gray-400">
                  No data found
                </td>
              </tr>
            ) : (
              data.map(r => (
                <tr key={r._id} className="border-t">

                  <td className="p-3">
                    {r.employeeId?.name}
                  </td>

                  <td className="text-blue-600 font-semibold">
                    ₹{r.netSalary}
                  </td>

                  <td>
                    <span className={`px-2 py-1 text-xs rounded 
                      ${r.status === "Paid" ? "bg-green-100 text-green-600" : "bg-yellow-100 text-yellow-600"}`}>
                      {r.status}
                    </span>
                  </td>

                </tr>
              ))
            )}
          </tbody>

        </table>
      </div>
    </Layout>
  );
}