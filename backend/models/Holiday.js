const mongoose = require("mongoose");

const schema = new mongoose.Schema({
  name: String,
  date: Date,
  type: {
    type: String,
    enum: ["Public", "Optional"],
    default: "Public"
  }
}, { timestamps: true });

module.exports = mongoose.model("Holiday", schema);