const express = require("express");
const cors = require("cors");
require("dotenv").config();
const connectDB = require("./config/db");
const logger = require("./middleware/logger");
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@test.com";
const ADMIN_PASS = process.env.ADMIN_PASS || "123456";
const adminCtrl = require("./controllers/adminController");

const app = express();
connectDB();
app.use(cors());
app.use(express.json({ limit: "2mb" }));
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});
app.get("/api/health", (req, res) => res.json({ status: "ok", service: "bg-erp-payroll" }));
adminCtrl.autoMarkHolidayAttendance();
app.use("/api/auth", require("./routes/auth"));
app.use("/api/employees", require("./routes/employee"));
app.use("/api/attendance", require("./routes/attendance"));
app.use("/api/leave", require("./routes/leave"));
app.use("/api/payroll", require("./routes/payroll"));
app.use("/api/reports", require("./routes/report"));
app.use("/api/holidays", require("./routes/holiday"));
app.use("/api/shift", require("./routes/shift"));
app.use("/api/dashboard", require("./routes/dashboard"));
app.use("/api/manager", require("./routes/managerRoutes"));
app.use("/api/admin", require("./routes/admin"));
app.use("/api/hr", require("./routes/hr"));
app.use("/api/erp", require("./routes/erpRoutes"));
app.use(logger);

app.listen(process.env.PORT, () =>
  console.log("Server running on port " + process.env.PORT)
);