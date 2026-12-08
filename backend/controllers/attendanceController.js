const Attendance = require("../models/Attendance");
const Holiday = require("../models/Holiday");
const Shift = require("../models/Shift");

// helper → आज की date normalize (important)
const getToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};
const getTodayRange = () => {
  const now = new Date();

  const start = new Date(now);
  start.setHours(0, 0, 0, 0);

  const end = new Date(now);
  end.setHours(23, 59, 59, 999);

  return { start, end };
};

// ====================== PUNCH IN ======================
exports.punchIn = async (req, res) => {
  try {
    if (req.user.role !== "employee") {
      return res.status(403).json({ msg: "Only employee allowed" });
    }

    const now = new Date();
    const { start, end } = getTodayRange();

    const holiday = await Holiday.findOne({
      date: { $gte: start, $lte: end }
    });

    if (holiday) {
      return res.status(400).json({
        msg: "Today is holiday"
      });
    }
    const existing = await Attendance.findOne({
      employeeId: req.user.id,
      date: { $gte: start, $lte: end },
    });

    // 🔥 CASE 1: holiday record
    if (existing && existing.status === "Holiday") {
      return res.status(400).json({ msg: "Today is holiday" });
    }

    // 🔥 CASE 2: already punched
    if (existing && existing.checkIn) {
      return res.status(400).json({ msg: "Already punched in" });
    }

    const shift = await Shift.findOne();
    const SHIFT_START = shift?.startTime || 9.5;

    const hours = now.getHours() + now.getMinutes() / 60;
    const status = hours > SHIFT_START ? "Late" : "Present";

    const record = await Attendance.create({
      employeeId: req.user.id,
      date: now, // ✅ full date save
      checkIn: now,
      status,
    });

    res.json(record);
  } catch (err) {
    res.status(500).json({ msg: "Punch in failed" });
  }
};

exports.punchOut = async (req, res) => {
  try {
    const { start, end } = getTodayRange();

    const record = await Attendance.findOne({
      employeeId: req.user.id,
      date: { $gte: start, $lte: end },
    });

    if (!record) {
      return res.status(400).json({ msg: "Punch-in first" });
    }

    // ❌ holiday block
    if (record.status === "Holiday") {
      return res.status(400).json({ msg: "Cannot punch-out on holiday" });
    }

    if (!record.checkIn) {
      return res.status(400).json({ msg: "Invalid record (no check-in)" });
    }

    if (record.checkOut) {
      return res.status(400).json({ msg: "Already punched out" });
    }

    const now = new Date();

    record.checkOut = now;

    const hours = (now - record.checkIn) / (1000 * 60 * 60);

    record.workingHours = Number(hours.toFixed(2));

    const STANDARD_HOURS = 9;

    if (record.workingHours > STANDARD_HOURS) {
      record.overtimeHours = Number(
        (record.workingHours - STANDARD_HOURS).toFixed(2)
      );
    }

    record.earlyExit = now.getHours() < 18;

    await record.save();

    res.json(record);

  } catch (err) {
    console.log(err);
    res.status(500).json({ msg: "Punch out failed" });
  }
};

// ====================== MY ATTENDANCE ======================
exports.getMyAttendance = async (req, res) => {
  try {
    const data = await Attendance.find({
      employeeId: req.user.id,
    }).sort({ date: -1 });

    res.json(data);
  } catch (err) {
    res.status(500).json({ msg: "Error fetching attendance" });
  }
};

// ====================== REQUEST CORRECTION ======================
exports.requestCorrection = async (req, res) => {
  try {
    const { id } = req.params;
    const { checkIn, checkOut, reason } = req.body;

    const attendance = await Attendance.findById(id);

    if (!attendance) {
      return res.status(404).json({ msg: "Not found" });
    }

    if (!checkIn || !checkOut) {
      return res.status(400).json({ msg: "Time required" });
    }

    const baseDate = new Date(attendance.date);

    const [inH, inM] = checkIn.split(":");
    const [outH, outM] = checkOut.split(":");

    const newCheckIn = new Date(baseDate);
    newCheckIn.setHours(Number(inH), Number(inM));

    const newCheckOut = new Date(baseDate);
    newCheckOut.setHours(Number(outH), Number(outM));

    // 🔥 validation
    if (newCheckOut <= newCheckIn) {
      return res.status(400).json({ msg: "Invalid time range" });
    }

    attendance.correctionRequested = true;
    attendance.correctionStatus = "Pending";
    attendance.correctionRequestedAt = new Date();

    // 🔥 SAVE AS DATE (IMPORTANT)
    attendance.correctionData = {
      checkIn: newCheckIn,
      checkOut: newCheckOut,
      reason,
    };

    await attendance.save();

    res.json({ message: "Correction requested" });

  } catch (err) {
    console.log(err);
    res.status(500).json({ msg: "Failed" });
  }
};
