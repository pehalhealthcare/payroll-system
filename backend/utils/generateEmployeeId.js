const Employee = require("../models/Employee");

module.exports = async function generateEmployeeId() {
  const count = await Employee.countDocuments();
  const next = count + 1;

  return `EMP${String(next).padStart(3, "0")}`;
};