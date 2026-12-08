require("dotenv").config();
const connectDB = require("./config/db");
const seedAdmin = require("./seeds/adminSeed");

const run = async () => {
  await connectDB();
  await seedAdmin();
  process.exit();
};

run();