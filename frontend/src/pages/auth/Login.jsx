import { useState } from "react";
import API from "../../services/api";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import { Eye, EyeOff, ChevronRight, ChevronDown } from "lucide-react";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const login = async (e) => {
    if (e) e.preventDefault();
    if (!email || !password) {
      return toast.error("All fields required");
    }

    try {
      setLoading(true);
      const res = await API.post("/auth/login", { email, password });

      localStorage.setItem("token", res.data.token);
      localStorage.setItem("role", res.data.role);
      localStorage.setItem("user", JSON.stringify(res.data.user));

      toast.success("Login successful");
      const erpRoles = [
        "super_admin",
        "purchase_manager",
        "sales_manager",
        "store_manager",
        "production_manager",
        "accountant"
      ];
      if (erpRoles.includes(res.data.role)) {
        navigate("/erp/dashboard");
      } else {
        navigate(`/${res.data.role}`);
      }
    } catch {
      toast.error("Invalid credentials");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="relative w-full min-h-screen overflow-hidden flex flex-col md:flex-row bg-[#9fd6f9]">
      {/* FLOWING COLORFUL WAVES BACKGROUND ACROSS FULL SCREEN */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full pointer-events-none select-none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#9cd5f8" />
            <stop offset="55%" stopColor="#89b8f2" />
            <stop offset="100%" stopColor="#b59be8" />
          </linearGradient>
          <linearGradient id="waveBlue" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1b6ef3" />
            <stop offset="100%" stopColor="#4f46e5" />
          </linearGradient>
          <linearGradient id="waveCoral" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f97316" />
            <stop offset="100%" stopColor="#ec4899" />
          </linearGradient>
          <linearGradient id="wavePurple" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7c3aed" />
            <stop offset="100%" stopColor="#db2777" />
          </linearGradient>
        </defs>
        <rect width="1440" height="900" fill="url(#bgGrad)" />
        <path
          d="M520,900 C640,620 860,440 1000,0 L1160,0 C1060,450 860,680 720,900 Z"
          fill="url(#waveBlue)"
          opacity="0.85"
        />
        <path
          d="M680,900 C820,640 1030,400 1160,0 L1270,0 C1190,420 1000,680 840,900 Z"
          fill="url(#waveCoral)"
          opacity="0.9"
        />
        <path
          d="M820,900 C950,660 1150,410 1275,0 L1440,0 L1440,900 Z"
          fill="url(#wavePurple)"
          opacity="0.55"
        />
        <path
          d="M1010,900 C1130,690 1280,460 1375,0 L1440,0 L1440,900 Z"
          fill="#fb7185"
          opacity="0.65"
        />
      </svg>

      {/* LEFT PANEL (Desktop: 40%, Mobile: Top Header) */}
      <div className="relative z-10 w-full md:w-[40%] bg-gradient-to-b from-[#d8f1ff]/95 via-[#bfe7fd]/95 to-[#9cd5f8]/95 p-6 sm:p-8 lg:p-12 flex flex-col justify-between md:rounded-r-[220px] border-b md:border-b-0 md:border-r border-white/60 shadow-[8px_0_32px_rgba(15,35,80,0.08)]">
        {/* Top Brand Label */}
        <div className="flex items-center justify-center md:justify-start">
          <span className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#102e5c]/80">
            Pehal Healthcare
          </span>
        </div>

        {/* Welcome Back Headline (Desktop) */}
        <div className="hidden md:block my-auto py-6">
          <h1 className="text-[44px] lg:text-[52px] font-extrabold text-[#102e5c] leading-[1.1] tracking-tight">
            Welcome to
            <br />
            pHcare ERP. . .
          </h1>
          <p className="text-sm font-medium text-[#2c4a73] mt-4 max-w-xs">
            Manufacturing, Raw Material Trading, Inventory, Accounts &amp; Payroll in one place.
          </p>
        </div>

        {/* Footer Copyright (Desktop) */}
        <p className="hidden md:block text-xs font-medium text-[#2c4a73]/80">
          © {new Date().getFullYear()} Pehal Healthcare. All rights reserved.
        </p>

        {/* Center Circular Gradient Seam Button */}
        <div className="hidden md:flex absolute -right-6 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-gradient-to-br from-[#7c3aed] to-[#ec4899] text-white items-center justify-center shadow-lg shadow-purple-700/30 border-2 border-white/80">
          <ChevronRight size={24} strokeWidth={2.5} />
        </div>
        <div className="flex md:hidden absolute left-1/2 -bottom-4 -translate-x-1/2 w-9 h-9 rounded-full bg-gradient-to-br from-[#7c3aed] to-[#ec4899] text-white items-center justify-center shadow-lg border-2 border-white/80">
          <ChevronDown size={18} strokeWidth={2.5} />
        </div>
      </div>

      {/* RIGHT PANEL: FROSTED GLASS SIGN IN FORM */}
      <div className="relative z-10 w-full md:w-[60%] flex-1 flex items-center justify-center p-6 sm:p-10 md:p-14">
        <div className="w-full max-w-[400px] bg-white/30 backdrop-blur-md border border-white/55 rounded-[24px] p-7 sm:p-9 shadow-[0_16px_44px_rgba(15,35,80,0.14)]">
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white shadow-md border-2 border-white flex items-center justify-center p-2 overflow-hidden">
              <img
                src="/pehal-logo.png"
                alt="Pehal Healthcare"
                className="w-full h-full object-contain"
              />
            </div>
          </div>

          <h2 className="text-[22px] sm:text-[25px] font-bold text-[#1e293b] text-center mb-6">
            Sign in to continue
          </h2>

          <form onSubmit={login} className="space-y-4">
            <div>
              <input
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-12 rounded-full bg-white/95 px-5 text-sm text-slate-800 placeholder:text-slate-400 outline-none shadow-[inset_0_2px_6px_rgba(15,23,42,0.06)] border border-white focus:ring-2 focus:ring-[#7c3aed]/35 transition"
              />
            </div>

            <div className="relative">
              <input
                type={show ? "text" : "password"}
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-12 rounded-full bg-white/95 pl-5 pr-12 text-sm text-slate-800 placeholder:text-slate-400 outline-none shadow-[inset_0_2px_6px_rgba(15,23,42,0.06)] border border-white focus:ring-2 focus:ring-[#7c3aed]/35 transition"
              />
              <button
                type="button"
                onClick={() => setShow(!show)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                aria-label={show ? "Hide password" : "Show password"}
              >
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <div className="flex items-center justify-between px-1 pt-0.5">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#eab308]"
                />
                <span>Remember Me</span>
              </label>
            </div>

            <div className="flex justify-center md:justify-end pt-2">
              <button
                type="submit"
                disabled={loading}
                className={`px-11 h-11 rounded-full text-white text-xs font-bold uppercase tracking-wider shadow-lg shadow-purple-700/30 transition-all ${
                  loading
                    ? "bg-slate-400 cursor-not-allowed"
                    : "bg-gradient-to-r from-[#6d18d8] via-[#8b2ce2] to-[#c048c8] hover:brightness-110 active:scale-[0.98]"
                }`}
              >
                {loading ? "Signing in..." : "LOGIN"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
