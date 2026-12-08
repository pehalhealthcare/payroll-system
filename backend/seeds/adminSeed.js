const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
require("dotenv").config();

const User = require("../models/User");

const seedAdmin = async () => {
  try {
    const existing = await User.findOne({ email: process.env.ADMIN_EMAIL });

    if (existing) {
      console.log("⚠️ Admin already exists");
      return;
    }

    const hash = await bcrypt.hash(process.env.ADMIN_PASS, 10);

    const admin = await User.create({
      name: "Super Admin",
      email: process.env.ADMIN_EMAIL,
      password: hash,
      role: "admin",
    });

    console.log("✅ Admin Created:");
    console.log({
      email: admin.email,
      password: process.env.ADMIN_PASS,
    });

  } catch (err) {
    console.error(err);
  }
};

module.exports = seedAdmin;