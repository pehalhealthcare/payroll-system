import { useEffect, useState } from "react";
import Layout from "../../components/layout/Layout";
import API from "../../services/api";
import { toast } from "react-hot-toast";

export default function Payroll() {
  const [data, setData] = useState([]);

  const fetch = async () => {
    const res = await API.get("/hr/payroll");
    setData(res.data);
  };

  useEffect(() => {
    fetch();
  }, []);

  const generate = async () => {
    await API.post("/hr/payroll/generate-all", {
      month: 4,
      year: 2026
    });
    toast.success("Payroll Generated");
    fetch();
  };

  const submit = async () => {
    await API.put("/hr/payroll/submit");
    toast.success("Submitted to Admin");
    fetch();
  };

  return (
    <Layout>
      <div className="flex justify-between mb-4">

        <h2 className="text-xl font-semibold">Payroll</h2>

        <div className="space-x-2">
          <button
            onClick={generate}
            className="bg-gradient-to-r from-[#1d6ef5] to-[#0e57d5] text-white hover:brightness-110 shadow-sm px-4 py-2 rounded"
          >
            Generate
          </button>

          <button
            onClick={submit}
            className="bg-green-600 text-white px-4 py-2 rounded"
          >
            Submit
          </button>
        </div>
      </div>

      <div className="bg-white rounded shadow overflow-x-auto">
        <table className="w-full min-w-[480px] text-sm">

          <thead className="bg-gray-100">
            <tr>
              <th>Name</th>
              <th>Net Salary</th>
              <th>Status</th>
            </tr>
          </thead>

          <tbody>
            {data.map(p => (
              <tr key={p._id} className="border-t text-center">
                <td>{p.employeeId?.name}</td>
                <td>₹{p.netSalary}</td>
                <td>{p.status}</td>
              </tr>
            ))}
          </tbody>

        </table>
      </div>
    </Layout>
  );
}