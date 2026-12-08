import { useEffect, useState } from "react";
import Layout from "../../components/layout/Layout";
import API from "../../services/api";
import toast from "react-hot-toast";

export default function CreateUser() {
  const [managers, setManagers] = useState([]);

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "employee",
    department: "",
    designation: "",
    basic: "",
    hra: "",
    allowance: "",
    deduction: "",
    managerId: "",
    joiningDate: "",
    employmentType: "full-time",
    costCenter: "general",
    hourlyRate: ""
  });

  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // ================= VALIDATION =================
  const validate = () => {
    let err = {};

    if (!form.name) err.name = "Name is required";

    if (!form.email) err.email = "Email required";
    else if (!/\S+@\S+\.\S+/.test(form.email))
      err.email = "Invalid email";

    if (!form.password || form.password.length < 6)
      err.password = "Min 6 characters";

    if (!form.department) err.department = "Required";
    if (!form.designation) err.designation = "Required";

    if (!form.basic || isNaN(form.basic))
      err.basic = "Invalid salary";

    setErrors(err);
    return Object.keys(err).length === 0;
  };

  // ================= SUBMIT =================
  const submit = async () => {
    if (!validate()) {
      toast.error("Please fix form errors");
      return;
    }

    try {
      await API.post("/employees", form);

      toast.success("Employee Created");

      setForm({
        name: "",
        email: "",
        password: "",
        role: "employee",
        department: "",
        designation: "",
        basic: "",
        hra: "",
        allowance: "",
        deduction: "",
        managerId: "",
        joiningDate: "",
        employmentType: "full-time"
      });

      setErrors({});

    } catch (err) {
      toast.error(err?.response?.data?.msg || "Creation failed");
    }
  };

  useEffect(() => {
    API.get("/employees?role=manager")
      .then(res => setManagers(res.data))
      .catch(() => toast.error("Failed to load managers"));
  }, []);

  return (
    <Layout>

      <div className="max-w-6xl mx-auto">

        <div className="mb-6">
          <h2 className="text-lg font-semibold text-slate-800">
            Create Employee
          </h2>
        </div>

        <div className="bg-white rounded-2xl shadow border p-6">

          <Section title="User Info">
            <Input label="Name" name="name" value={form.name} onChange={handleChange} error={errors.name} />
            <Input label="Email" name="email" value={form.email} onChange={handleChange} error={errors.email} />
            <Input label="Password" type="password" name="password" value={form.password} onChange={handleChange} error={errors.password} />
            <Input label="Joining Date" type="date" name="joiningDate" value={form.joiningDate} onChange={handleChange} />
          </Section>

          <Section title="Job Info">
            <Select label="Role" name="role" value={form.role} onChange={handleChange}>
              <option value="employee">Employee</option>
              <option value="hr">HR Manager</option>
              <option value="manager">Manager</option>
              <option value="purchase_manager">Purchase Manager</option>
              <option value="sales_manager">Sales Manager</option>
              <option value="store_manager">Store / Inventory Manager</option>
              <option value="production_manager">Production Manager</option>
              <option value="accountant">Accountant</option>
              <option value="admin">Admin</option>
              <option value="super_admin">Super Admin</option>
            </Select>

            <Input label="Department" name="department" value={form.department} onChange={handleChange} error={errors.department} />
            <Input label="Designation" name="designation" value={form.designation} onChange={handleChange} error={errors.designation} />

            <Select label="ERP Cost Center" name="costCenter" value={form.costCenter} onChange={handleChange}>
              <option value="general">General</option>
              <option value="production">Production / Manufacturing</option>
              <option value="warehouse">Warehouse / Store</option>
              <option value="purchase">Purchase</option>
              <option value="sales">Sales</option>
              <option value="admin">Admin & Finance</option>
            </Select>

            <Input label="Hourly Labour Rate (Optional)" name="hourlyRate" value={form.hourlyRate} onChange={handleChange} />

            <Select label="Manager" name="managerId" value={form.managerId} onChange={handleChange}>
              <option value="">Select Manager</option>
              {managers.map(m => (
                <option key={m._id} value={m._id}>{m.name}</option>
              ))}
            </Select>
          </Section>

          <Section title="Salary">
            <Input label="Basic" name="basic" value={form.basic} onChange={handleChange} error={errors.basic} />
            <Input label="HRA" name="hra" value={form.hra} onChange={handleChange} />
            <Input label="Allowance" name="allowance" value={form.allowance} onChange={handleChange} />
            <Input label="Deduction" name="deduction" value={form.deduction} onChange={handleChange} />
          </Section>

          <div className="flex justify-end mt-6">
            <button
              onClick={submit}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg"
            >
              Create Employee
            </button>
          </div>

        </div>
      </div>

    </Layout>
  );
}

/* ================= COMPONENTS ================= */

const Section = ({ title, children }) => (
  <div className="mb-8">
    <h3 className="text-sm font-semibold text-gray-700 mb-4 border-b pb-2">
      {title}
    </h3>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {children}
    </div>
  </div>
);

const Input = ({ label, error, ...props }) => (
  <div>
    <label className="text-sm text-gray-600">{label}</label>
    <input
      {...props}
      className={`w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 outline-none ${
        error ? "border-red-500 focus:ring-red-300" : "focus:ring-blue-500"
      }`}
    />
    {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
  </div>
);

const Select = ({ label, children, ...props }) => (
  <div>
    <label className="text-sm text-gray-600">{label}</label>
    <select
      {...props}
      className="w-full mt-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
    >
      {children}
    </select>
  </div>
);