const mongoose = require("mongoose");

const schema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  password: String,
  role: {
    type: String,
    enum: [
      "super_admin",
      "admin",
      "hr",
      "manager",
      "employee",
      "purchase_manager",
      "sales_manager",
      "store_manager",
      "production_manager",
      "accountant"
    ],
    default: "employee",
  },
   refreshToken: String
});

module.exports = mongoose.model("User", schema);