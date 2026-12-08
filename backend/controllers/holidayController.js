const Holiday = require("../models/Holiday");

// CREATE
exports.createHoliday = async (req, res) => {
  try {
    const holiday = await Holiday.create(req.body);
    res.json(holiday);
  } catch {
    res.status(500).json({ msg: "Error creating holiday" });
  }
};

// GET ALL
exports.getHolidays = async (req, res) => {
  const data = await Holiday.find().sort({ date: 1 });
  res.json(data);
};

// DELETE
exports.deleteHoliday = async (req, res) => {
  await Holiday.findByIdAndDelete(req.params.id);
  res.json({ msg: "Deleted" });
};