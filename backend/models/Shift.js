const mongoose = require("mongoose");

module.exports = mongoose.model("Shift", new mongoose.Schema({
  name: String,
  startTime: String,
  endTime: String
}));