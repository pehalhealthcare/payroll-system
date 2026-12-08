import { useEffect, useState } from "react";
import Layout from "../../components/layout/Layout";
import API from "../../services/api";
import { toast } from "react-hot-toast";

export default function Payslip() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

const rawUser = JSON.parse(localStorage.getItem("user") || "{}");

// 🔥 FORCE CORRECT STRUCTURE
const userId = rawUser?._id || rawUser?.id || null;
const userName = rawUser?.name || "Employee";

  console.log("FULL USER:", rawUser);
  console.log("FINAL USER ID:", userId);

  const fetchPayslip = async () => {
    try {
      console.log("🚀 CALLING API...");

      const res = await API.get("/payroll");

      console.log("✅ RESPONSE:", res.data);

      setData(res.data);
    } catch (err) {
      console.log("❌ ERROR:", err.response?.data || err);
      toast.error(err.response?.data?.msg || "No payslip found");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // ❌ REMOVE BLOCKING CONDITION
    fetchPayslip();
  }, []);

  const downloadPDF = async () => {
  try {
    const res = await API.get("/payroll/payslip", {
      responseType: "blob",
    });

    const file = new Blob([res.data], { type: "application/pdf" });
    const url = window.URL.createObjectURL(file);

    const link = document.createElement("a");
    link.href = url;
    link.download = "payslip.pdf";
    link.click();

    window.URL.revokeObjectURL(url); // ✅ cleanup

    toast.success("Downloaded");
  } catch (err) {
    console.log(err);
    toast.error("Download failed");
  }
};

  // ✅ LOADER
  if (loading)
    return (
      <Layout>
        <div className="flex justify-center items-center h-40">
          <div className="animate-spin h-8 w-8 border-4 border-blue-500 border-t-transparent rounded-full"></div>
        </div>
      </Layout>
    );

  if (!data)
    return (
      <Layout>
        <div className="text-center mt-10 text-gray-500">
          No payslip available
        </div>
      </Layout>
    );

  return (
    <Layout>
      <div className="max-w-4xl mx-auto bg-white shadow-xl rounded-2xl border">

        {/* HEADER */}
        <div className="bg-gradient-to-r from-indigo-600 to-blue-600 text-white p-4 sm:p-6 flex flex-wrap justify-between items-center gap-3 rounded-t-2xl">
          <div>
            <h2 className="text-xl font-bold">Salary Payslip</h2>
            <p className="text-sm opacity-80">
              {data.month}/{data.year}
            </p>
          </div>

          <button
            onClick={downloadPDF}
            className="bg-white text-[#2563eb] px-4 py-2 rounded-lg text-sm font-semibold shadow"
          >
            Download
          </button>
        </div>

        {/* EMPLOYEE INFO */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 sm:p-6 border-b text-sm">
          <Info label="Employee Name" value={userName} />
          <Info label="Employee ID" value={userId} />
          <Info label="Status" value={data.status} />
          <Info label="Present Days" value={data.presentDays} />
        </div>

        {/* BODY */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 p-4 sm:p-6">

          {/* EARNINGS */}
          <div>
            <h4 className="font-semibold mb-3 border-b pb-1">
              Earnings
            </h4>

            <Row label="Basic" value={data.basic} />
            <Row label="HRA" value={data.hra} />
            <Row label="Allowance" value={data.allowance} />
            <Row label="Overtime" value={data.overtimePay} />

            <Total
              label="Total Earnings"
              value={
                Number(data.basic || 0) +
                Number(data.hra || 0) +
                Number(data.allowance || 0) +
                Number(data.overtimePay || 0)
              }
            />
          </div>

          {/* DEDUCTIONS */}
          <div>
            <h4 className="font-semibold mb-3 border-b pb-1">
              Deductions
            </h4>

            <Row label="PF" value={data.pf} />
            <Row label="ESI" value={data.esi} />
            <Row label="PT" value={data.pt} />

            <Total
              label="Total Deductions"
              value={
                Number(data.pf || 0) +
                Number(data.esi || 0) +
                Number(data.pt || 0)
              }
              red
            />
          </div>
        </div>

        {/* NET */}
        <div className="bg-gray-50 p-6 flex justify-between text-lg font-semibold">
          <span>Net Salary</span>
          <span className="text-green-600 text-2xl">
            ₹{Number(data.netSalary || 0).toFixed(2)}
          </span>
        </div>
      </div>
    </Layout>
  );
}

/* 🔥 COMPONENTS */

const Row = ({ label, value }) => (
  <div className="flex justify-between text-sm py-1">
    <span>{label}</span>
    <span>₹{Number(value || 0).toFixed(2)}</span>
  </div>
);

const Total = ({ label, value, red }) => (
  <div className={`flex justify-between mt-2 pt-2 border-t font-semibold ${red ? "text-red-600" : ""}`}>
    <span>{label}</span>
    <span>₹{Number(value || 0).toFixed(2)}</span>
  </div>
);

const Info = ({ label, value }) => (
  <div>
    <p className="text-gray-400 text-xs">{label}</p>
    <p className="font-medium">{value || "N/A"}</p>
  </div>
);