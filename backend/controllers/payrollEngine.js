const Employee = require("../models/Employee");
const Attendance = require("../models/Attendance");
const Leave = require("../models/Leave");
const Holiday = require("../models/Holiday");

module.exports = async (empId, month, year) => {
  const emp = await Employee.findOne({ userId: empId });

  if (!emp) throw new Error("Employee not found");

  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 0, 23, 59, 59);

  const totalDays = new Date(year, month, 0).getDate();

  // ✅ attendance
  const attendance = await Attendance.find({
    employeeId: empId,
    date: { $gte: start, $lte: end }
  });

  // ✅ holidays
  const holidays = await Holiday.find({
    date: { $gte: start, $lte: end }
  });

  const holidayDates = holidays.map(h =>
    new Date(h.date).toDateString()
  );

  let present = 0;
  let halfDay = 0;
  let absent = 0;
  let overtimeHours = 0;

  attendance.forEach(a => {
    const day = new Date(a.date).getDay();
    const isSunday = day === 0;

    const isHoliday = holidayDates.includes(
      new Date(a.date).toDateString()
    );

    // ❗ FIX: holiday/sunday skip ONLY if no work
    if ((isSunday || isHoliday) && (!a.workingHours || a.workingHours === 0)) {
      return;
    }

    // ✅ PROPER LOGIC
    if (a.workingHours >= 9) present++;
    else if (a.workingHours >= 4) halfDay++;
    else absent++;

    overtimeHours += a.overtimeHours || 0;
  });

  // ✅ leaves (ONLY LOP)
  const leaves = await Leave.find({
    employeeId: empId,
    status: "Approved",
    fromDate: { $lte: end },
    toDate: { $gte: start }
  });

  let lop = 0;

  leaves.forEach(l => {
    if (l.type === "LOP") {
      const days =
        (new Date(l.toDate) - new Date(l.fromDate)) /
          (1000 * 60 * 60 * 24) + 1;

      lop += days;
    }
  });

  // ✅ FIX: working days (remove Sundays also)
  const sundays = Array.from({ length: totalDays }, (_, i) => {
    const d = new Date(year, month - 1, i + 1);
    return d.getDay() === 0;
  }).filter(Boolean).length;

  const workingDays = totalDays - holidayDates.length - sundays;

  // ❗ SAFETY
  if (workingDays <= 0) {
    return {
      basic: 0,
      hra: 0,
      allowance: 0,
      pf: 0,
      esi: 0,
      pt: 0,
      lop: 0,
      presentDays: 0,
      halfDays: 0,
      netSalary: 0
    };
  }

  const payableDays = present + halfDay * 0.5;

  const perDay = Math.max(0, Number(emp.basic) || 0) / workingDays;

  // ✅ earnings
  const earnedBasic = Math.max(0, perDay * payableDays);
  const hra = Math.max(0, ((Number(emp.hra) || 0) / workingDays) * payableDays);
  const allowance = Math.max(0, ((Number(emp.allowance) || 0) / workingDays) * payableDays);

  const hourlyRate = perDay / 9;
  const overtimePay = Math.max(0, overtimeHours * hourlyRate);

  const earnedGross = earnedBasic + hra + allowance + overtimePay;

  // ✅ deductions
  const pf = earnedBasic * 0.12;
  const esi = earnedGross * 0.0075;

  // ❗ FIX: PT only if salary positive
  const pt = earnedGross > 15000 ? 200 : 0;

  const lopAmount = lop * perDay;
  const deduction =
  ((emp.deduction || 0) / workingDays) * payableDays;

  const totalDeduction =
  pf + esi + pt + lopAmount + deduction;

  // ❗ FINAL FIX: NO NEGATIVE SALARY
  const netSalary = Math.max(0, earnedGross - totalDeduction);

  return {
    basic: Number(earnedBasic.toFixed(2)),
    hra: Number(hra.toFixed(2)),
    allowance: Number(allowance.toFixed(2)),
    overtimeHours,
    overtimePay: Number(overtimePay.toFixed(2)),
    pf: Number(pf.toFixed(2)),
    esi: Number(esi.toFixed(2)),
    pt,
    lop,
    presentDays: present,
    halfDays: halfDay,
    netSalary: Number(netSalary.toFixed(2))
  };
};