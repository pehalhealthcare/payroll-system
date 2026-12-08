const AuditLog = require("../models/AuditLog");

/**
 * Generate sequential document number like PO-2026-0001.
 * Uses countDocuments + collision check with timestamp fallback.
 */
exports.generateDocNumber = async (prefix, Model, field) => {
  const year = new Date().getFullYear();
  const pattern = new RegExp(`^${prefix}-${year}-`);
  const count = await Model.countDocuments({ [field]: pattern });
  let seq = count + 1;
  let candidate = `${prefix}-${year}-${String(seq).padStart(4, "0")}`;

  // Ensure uniqueness in case of deletions
  while (await Model.exists({ [field]: candidate })) {
    seq += 1;
    candidate = `${prefix}-${year}-${String(seq).padStart(4, "0")}`;
  }
  return candidate;
};

/**
 * Record an audit log entry without throwing on secondary logging failure.
 */
exports.logAudit = async ({
  userId,
  action,
  module = "erp",
  entityType,
  entityId,
  documentNumber,
  details
}) => {
  try {
    await AuditLog.create({
      userId,
      action,
      module,
      entityType,
      entityId,
      documentNumber,
      details
    });
  } catch (err) {
    console.error("Audit log error:", err.message);
  }
};

exports.ERP_ROLES = {
  SUPER_ADMIN: "super_admin",
  ADMIN: "admin",
  PURCHASE_MANAGER: "purchase_manager",
  SALES_MANAGER: "sales_manager",
  STORE_MANAGER: "store_manager",
  PRODUCTION_MANAGER: "production_manager",
  ACCOUNTANT: "accountant",
  HR: "hr",
  MANAGER: "manager",
  EMPLOYEE: "employee"
};
