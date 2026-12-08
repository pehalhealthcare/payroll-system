import { useEffect, useState } from "react";
import Layout from "../../components/layout/Layout";
import API from "../../services/api";
import { toast } from "react-hot-toast";
import { useParams } from "react-router-dom";

export default function EditSalary() {
  const { id } = useParams();

  const [form, setForm] = useState({
    basic: "",
    hra: "",
    allowance: "",
    deduction: ""
  });

  const [loading, setLoading] = useState(true);

  const fetch = async () => {
    try {
      const res = await API.get(`/admin/employee/${id}`);

      setForm({
        basic: res.data.basic || "",
        hra: res.data.hra || "",
        allowance: res.data.allowance || "",
        deduction: res.data.deduction || ""
      });

    } catch {
      toast.error("Employee not found");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetch();
  }, [id]);

  const update = async () => {
    try {
      await API.put(`/admin/salary/${id}`, form);
      toast.success("Salary updated");
    } catch {
      toast.error("Error updating");
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="p-6 text-gray-500">Loading...</div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-xl mx-auto bg-white p-6 rounded-xl shadow">

        <h2 className="text-xl font-semibold mb-4">
          Edit Salary Structure
        </h2>

        <Input label="Basic" name="basic" value={form.basic} setForm={setForm} />
        <Input label="HRA" name="hra" value={form.hra} setForm={setForm} />
        <Input label="Allowance" name="allowance" value={form.allowance} setForm={setForm} />
        <Input label="Deduction" name="deduction" value={form.deduction} setForm={setForm} />

        <button
          onClick={update}
          className="w-full mt-4 bg-gradient-to-r from-[#1d6ef5] to-[#0e57d5] text-white hover:brightness-110 shadow-sm py-2 rounded-lg"
        >
          Update Salary
        </button>

      </div>
    </Layout>
  );
}

const Input = ({ label, name, value, setForm }) => (
  <div className="mb-3">
    <label className="text-sm">{label}</label>
    <input
      type="number"
      min="0"
      value={value}
      onChange={(e) =>
        setForm(prev => ({ ...prev, [name]: Math.max(0, Number(e.target.value) || 0) }))
      }
      className="w-full border p-2 rounded mt-1"
    />
  </div>
);