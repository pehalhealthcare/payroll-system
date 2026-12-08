import { useEffect, useState } from "react";
import Layout from "../../components/layout/Layout";
import API from "../../services/api";

export default function EmployeePayrollView() {
  const [data, setData] = useState([]);

  useEffect(() => {
    API.get("/admin/payroll").then(res => setData(res.data));
  }, []);

  return (
    <Layout>
      <h2 className="text-xl mb-4">Employee Payroll Breakdown</h2>

      <table className="w-full bg-white border">
        <thead>
          <tr>
            <th>Name</th>
            <th>Present Days</th>
            <th>LOP</th>
            <th>Overtime</th>
            <th>Net Salary</th>
          </tr>
        </thead>

        <tbody>
          {data.map(p => (
            <tr key={p._id} className="text-center border-t">
              <td>{p.employeeId?.name}</td>
              <td>{p.presentDays}</td>
              <td>{p.lopDays}</td>
              <td>{p.overtimeHours}</td>
              <td>₹{p.netSalary}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Layout>
  );
}