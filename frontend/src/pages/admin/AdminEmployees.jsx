import { useEffect, useState } from "react";
import Layout from "../../components/layout/Layout";
import API from "../../services/api";
import { useNavigate } from "react-router-dom";

export default function AdminEmployees() {
  const [data, setData] = useState([]);
  const navigate = useNavigate();

  const fetchData = async () => {
    const res = await API.get("/admin/employees");
    setData(res.data);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const deleteEmp = async (id) => {
    if (!window.confirm("Are you sure to delete this employee?")) return;
    await API.delete(`/employees/${id}`);
    fetchData();
  };

  return (
    <Layout>

      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-xl font-semibold text-gray-800">
            Employees
          </h2>
          <p className="text-sm text-gray-500">
            Manage all employees in your organization
          </p>
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-white border rounded-xl overflow-hidden">

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px]">

            {/* Head */}
            <thead className="bg-gray-50 text-gray-600 text-sm">
              <tr>
                <th className="p-4 text-left font-medium">Employee</th>
                <th className="text-left font-medium">Department</th>
                <th className="text-left font-medium">Designation</th>
                <th className="text-left font-medium">Salary</th>
                <th className="text-center font-medium">Action</th>
              </tr>
            </thead>

            {/* Body */}
            <tbody>

              {data.length === 0 ? (
                <tr>
                  <td colSpan="5" className="text-center py-10 text-gray-400">
                    No employees found
                  </td>
                </tr>
              ) : (
                data.map((emp) => (
                  <tr
                    key={emp._id}
                    className="border-t hover:bg-gray-50 transition text-sm"
                  >

                    {/* Name */}
                    <td className="p-4">
                      <div className="flex items-center gap-3">

                        {/* Avatar */}
                        <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-semibold text-sm">
                          {(emp.userId?.name || emp.name)?.[0]}
                        </div>

                        <div>
                          <p className="font-medium text-gray-800">
                            {emp.userId?.name || emp.name}
                          </p>
                          <p className="text-xs text-gray-500">
                            {emp.userId?.email || ""}
                          </p>
                        </div>

                      </div>
                    </td>

                    {/* Department */}
                    <td className="text-gray-700">
                      {emp.department || "-"}
                    </td>

                    {/* Designation */}
                    <td className="text-gray-700">
                      {emp.designation || "-"}
                    </td>

                    {/* Salary */}
                    <td>
                      <span className="font-semibold text-blue-600">
                        ₹{(emp.basic || 0) + (emp.hra || 0) + (emp.allowance || 0) - (emp.deduction || 0)}
                      </span>
                    </td>

                    {/* Action */}
                    <td className="text-center space-x-2">

                      <button
                        onClick={() => navigate(`/admin/salary/${emp._id}`)}
                        className="bg-blue-500 text-white px-3 py-1 rounded-lg text-xs"
                      >
                        Edit Salary
                      </button>

                      <button
                        onClick={() => deleteEmp(emp._id)}
                        className="bg-red-50 text-red-600 hover:bg-red-100 px-3 py-1 rounded-lg text-xs"
                      >
                        Delete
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