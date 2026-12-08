import { useEffect, useState } from "react";
import Layout from "../../components/layout/Layout";
import API from "../../services/api";
import { toast } from "react-hot-toast";

export default function Profile() {
  const [user, setUser] = useState(null);
  const [edit, setEdit] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: "",
    password: ""
  });

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const res = await API.get("/auth/me");
      setUser(res.data);

      setForm({
        name: res.data.name || "",
        password: ""
      });
    } catch {
      toast.error("Failed to load profile");
    }
  };

  const validate = () => {
    if (!form.name.trim()) {
      toast.error("Name is required");
      return false;
    }

    if (form.password && form.password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return false;
    }

    return true;
  };

  const update = async () => {
    if (!validate()) return;

    try {
      setSaving(true);

      const payload = { name: form.name };
      if (form.password) payload.password = form.password;

      await API.put("/auth/update", payload);

      toast.success("Profile updated successfully");

      setEdit(false);
      fetchProfile();
    } catch (err) {
      toast.error(err.response?.data?.msg || "Update failed");
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return (
      <Layout>
        <div className="p-6 text-gray-500">Loading profile...</div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-5xl mx-auto">

        {/* HEADER */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-lg font-semibold text-slate-800">
              Profile Settings
            </h2>
            <p className="text-sm text-gray-500">
              Update your personal information
            </p>
          </div>

          {!edit && (
            <button
              onClick={() => setEdit(true)}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-5 py-2 rounded-lg text-sm shadow hover:opacity-90"
            >
              Edit Profile
            </button>
          )}
        </div>

        {/* MAIN CARD */}
        <div className="bg-white rounded-2xl shadow-lg border p-6">

          {/* TOP PROFILE */}
          <div className="flex items-center gap-6 border-b pb-6 flex-wrap">

            <div className="w-20 h-20 rounded-full bg-gradient-to-r from-indigo-500 to-blue-500 flex items-center justify-center text-white text-2xl font-bold shadow">
              {user.name?.charAt(0)}
            </div>

            <div className="flex-1">
              <h3 className="text-xl font-semibold text-gray-800">
                {user.name}
              </h3>
              <p className="text-gray-500 text-sm">{user.email}</p>

              <span className="mt-2 inline-block text-xs bg-indigo-100 text-[#2563eb] px-3 py-1 rounded-full capitalize">
                {user.role}
              </span>
            </div>

          </div>

          {/* FORM SECTION */}
          <div className="grid md:grid-cols-2 gap-6 mt-6">

            {/* NAME */}
            <div>
              <label className="text-sm font-medium text-gray-600">
                Full Name
              </label>

              {edit ? (
                <input
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                  className="w-full mt-2 border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                />
              ) : (
                <div className="mt-2 bg-gray-50 border rounded-lg px-3 py-2 text-sm">
                  {user.name}
                </div>
              )}
            </div>

            {/* EMAIL */}
            <div>
              <label className="text-sm font-medium text-gray-600">
                Email Address
              </label>

              <div className="mt-2 bg-gray-50 border rounded-lg px-3 py-2 text-sm">
                {user.email}
              </div>
            </div>

            {/* PASSWORD */}
            {edit && (
              <div className="md:col-span-2">
                <label className="text-sm font-medium text-gray-600">
                  New Password
                </label>

                <input
                  type="password"
                  value={form.password}
                  placeholder="Enter new password"
                  onChange={(e) =>
                    setForm({ ...form, password: e.target.value })
                  }
                  className="w-full mt-2 border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                />

                <p className="text-xs text-gray-400 mt-1">
                  Minimum 6 characters required
                </p>
              </div>
            )}

          </div>

          {/* BUTTONS */}
          {edit && (
            <div className="flex justify-end gap-3 mt-8">

              <button
                onClick={() => {
                  setEdit(false);
                  setForm({
                    name: user.name,
                    password: ""
                  });
                }}
                className="px-5 py-2 rounded-lg border text-sm hover:bg-gray-50"
              >
                Cancel
              </button>

              <button
                onClick={update}
                disabled={saving}
                className={`px-6 py-2 rounded-lg text-white text-sm ${
                  saving
                    ? "bg-gray-400"
                    : "bg-blue-600 hover:bg-blue-700"
                }`}
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>

            </div>
          )}

        </div>
      </div>
    </Layout>
  );
}