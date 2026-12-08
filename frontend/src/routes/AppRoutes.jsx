import { Routes, Route, Navigate } from "react-router-dom";
import Login from "../pages/auth/Login.jsx";

import AdminDashboard from "../pages/admin/AdminDashboard.jsx";
import HRDashboard from "../pages/hr/HRDashboard.jsx";
import Employees from "../pages/hr/Employees.jsx";
import Payroll from "../pages/hr/Payroll.jsx";
import LeaveApproval from "../pages/hr/LeaveApproval.jsx";

import ManagerDashboard from "../pages/manager/ManagerDashboard.jsx";

import EmployeeDashboard from "../pages/employee/EmployeeDashboard.jsx";
import Attendance from "../pages/employee/Attendance.jsx";
import Leave from "../pages/employee/Leave.jsx";
import Payslip from "../pages/employee/Payslip.jsx";
import Profile from "../pages/employee/Profile.jsx";

import ProtectedRoute from "./ProtectedRoute.jsx";
import TeamAttendance from "../pages/manager/TeamAttendance.jsx";
import Approvals from "../pages/manager/Approvals.jsx";
import CreateUser from "../pages/admin/CreateUser.jsx";
import AdminEmployees from "../pages/admin/AdminEmployees.jsx";
import AdminAttendance from "../pages/admin/Attendance.jsx";
import Leaves from "../pages/admin/Leaves.jsx";
import AdminPayroll from "../pages/admin/Payroll.jsx";
import Reports from "../pages/admin/Reports.jsx";
import Holidays from "../pages/admin/Holidays.jsx";
import EditSalary from "../pages/admin/EditSalary.jsx";
import HRAttendance from "../pages/hr/Attendance.jsx";

import ErpDashboard from "../pages/erp/ErpDashboard.jsx";
import Warehouses from "../pages/erp/Warehouses.jsx";
import RawMaterials from "../pages/erp/RawMaterials.jsx";
import StockMovements from "../pages/erp/StockMovements.jsx";
import Suppliers from "../pages/erp/Suppliers.jsx";
import PurchaseOrders from "../pages/erp/PurchaseOrders.jsx";
import Customers from "../pages/erp/Customers.jsx";
import SalesOrders from "../pages/erp/SalesOrders.jsx";
import FinishedGoods from "../pages/erp/FinishedGoods.jsx";
import ProductionOrders from "../pages/erp/ProductionOrders.jsx";
import Accounts from "../pages/erp/Accounts.jsx";
import ErpReports from "../pages/erp/ErpReports.jsx";
export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Login />} />

      {/* ADMIN */}
      <Route path="/admin" element={
        <ProtectedRoute role="admin">
          <AdminDashboard />
        </ProtectedRoute>
      } />
      <Route path="/admin/create-user" element={
        <ProtectedRoute role="admin">
          <CreateUser />
        </ProtectedRoute>
      } />

      <Route path="/admin/employees" element={
        <ProtectedRoute role="admin">
          <AdminEmployees />
        </ProtectedRoute>
      } />
      <Route path="/admin/attendance" element={
        <ProtectedRoute role="admin">
          <AdminAttendance />
        </ProtectedRoute>
      } />
       <Route path="/admin/holidays" element={
        <ProtectedRoute role="admin">
          <Holidays/>
        </ProtectedRoute>
      } />
         <Route path="/admin/salary/:id" element={
        <ProtectedRoute role="admin">
          <EditSalary/>
        </ProtectedRoute>
      } />

      <Route path="/admin/leaves" element={
        <ProtectedRoute role="admin">
          <Leaves />
        </ProtectedRoute>
      } />

      <Route path="/admin/payroll" element={
        <ProtectedRoute role="admin">
          <AdminPayroll />
        </ProtectedRoute>
      } />

      <Route path="/admin/reports" element={
        <ProtectedRoute role="admin">
          <Reports />
        </ProtectedRoute>
      } />
      {/* HR */}
      <Route path="/hr" element={
        <ProtectedRoute role="hr">
          <HRDashboard />
        </ProtectedRoute>
      } />

      <Route path="/hr/employees" element={
        <ProtectedRoute role="hr">
          <Employees />
        </ProtectedRoute>
      } />
      <Route path="/hr/attendance" element={
  <ProtectedRoute role="hr">
    <HRAttendance />
  </ProtectedRoute>
} />

      <Route path="/hr/payroll" element={
        <ProtectedRoute role="hr">
          <Payroll />
        </ProtectedRoute>
      } />

      <Route path="/hr/leave-approval" element={
        <ProtectedRoute role="hr">
          <LeaveApproval />
        </ProtectedRoute>
      } />

      {/* MANAGER */}
      <Route path="/manager" element={
        <ProtectedRoute role="manager">
          <ManagerDashboard />
        </ProtectedRoute>
      } />

      <Route path="/manager/attendance" element={
        <ProtectedRoute role="manager"><TeamAttendance /></ProtectedRoute>
      } />

      <Route path="/manager/approvals" element={
        <ProtectedRoute role="manager"><Approvals /></ProtectedRoute>
      } />

      {/* EMPLOYEE */}
      <Route path="/employee" element={
        <ProtectedRoute role="employee">
          <EmployeeDashboard />
        </ProtectedRoute>
      } />

      <Route path="/employee/attendance" element={
        <ProtectedRoute role="employee">
          <Attendance />
        </ProtectedRoute>
      } />

      <Route path="/employee/leave" element={
        <ProtectedRoute role="employee">
          <Leave />
        </ProtectedRoute>
      } />

      <Route path="/employee/payslip" element={
        <ProtectedRoute role="employee">
          <Payslip />
        </ProtectedRoute>
      } />

      <Route path="/employee/profile" element={
        <ProtectedRoute role="employee">
          <Profile />
        </ProtectedRoute>
      } />

      {/* ERP MODULES */}
      <Route path="/erp/dashboard" element={
        <ProtectedRoute roles={["super_admin", "admin", "purchase_manager", "sales_manager", "store_manager", "production_manager", "accountant", "hr", "manager"]}>
          <ErpDashboard />
        </ProtectedRoute>
      } />
      <Route path="/erp/warehouses" element={
        <ProtectedRoute roles={["super_admin", "admin", "store_manager"]}>
          <Warehouses />
        </ProtectedRoute>
      } />
      <Route path="/erp/raw-materials" element={
        <ProtectedRoute roles={["super_admin", "admin", "store_manager", "purchase_manager", "production_manager", "sales_manager"]}>
          <RawMaterials />
        </ProtectedRoute>
      } />
      <Route path="/erp/stock-movements" element={
        <ProtectedRoute roles={["super_admin", "admin", "store_manager", "production_manager"]}>
          <StockMovements />
        </ProtectedRoute>
      } />
      <Route path="/erp/suppliers" element={
        <ProtectedRoute roles={["super_admin", "admin", "purchase_manager", "accountant"]}>
          <Suppliers />
        </ProtectedRoute>
      } />
      <Route path="/erp/purchase-orders" element={
        <ProtectedRoute roles={["super_admin", "admin", "purchase_manager", "store_manager", "accountant"]}>
          <PurchaseOrders />
        </ProtectedRoute>
      } />
      <Route path="/erp/customers" element={
        <ProtectedRoute roles={["super_admin", "admin", "sales_manager", "accountant"]}>
          <Customers />
        </ProtectedRoute>
      } />
      <Route path="/erp/sales-orders" element={
        <ProtectedRoute roles={["super_admin", "admin", "sales_manager", "store_manager", "accountant"]}>
          <SalesOrders />
        </ProtectedRoute>
      } />
      <Route path="/erp/products" element={
        <ProtectedRoute roles={["super_admin", "admin", "production_manager", "sales_manager", "store_manager"]}>
          <FinishedGoods />
        </ProtectedRoute>
      } />
      <Route path="/erp/production" element={
        <ProtectedRoute roles={["super_admin", "admin", "production_manager", "store_manager"]}>
          <ProductionOrders />
        </ProtectedRoute>
      } />
      <Route path="/erp/accounts" element={
        <ProtectedRoute roles={["super_admin", "admin", "accountant"]}>
          <Accounts />
        </ProtectedRoute>
      } />
      <Route path="/erp/reports" element={
        <ProtectedRoute roles={["super_admin", "admin", "accountant", "hr"]}>
          <ErpReports />
        </ProtectedRoute>
      } />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}