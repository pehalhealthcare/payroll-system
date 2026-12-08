import axios from "axios";
import toast from "react-hot-toast";

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  timeout: 15000,
});

API.interceptors.request.use((req) => {
  const token = localStorage.getItem("token");
  if (token) req.headers.Authorization = `Bearer ${token}`;
  return req;
});

API.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err.response?.status;
    const msg = err.response?.data?.msg || (err.code === "ERR_NETWORK" ? "Cannot connect to backend server" : "Server error");

    if (status === 401 && !err.config?.url?.includes("/auth/login")) {
      localStorage.clear();
      toast.error("Session expired. Please login again.");
      if (window.location.pathname !== "/") {
        window.location.href = "/";
      }
    } else if (!err.config?.url?.includes("/auth/login")) {
      toast.error(msg);
    }

    return Promise.reject(err);
  }
);

export default API;
