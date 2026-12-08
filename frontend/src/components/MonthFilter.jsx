import { useState, useEffect } from "react";

export default function MonthFilter({ onChange }) {
  const now = new Date();

  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());

  useEffect(() => {
    onChange({ month, year });
  }, [month, year]);

  return (
    <div className="flex gap-3 items-center bg-white p-3 rounded-xl shadow-sm border">

      {/* Month */}
      <select
        value={month}
        onChange={(e) => setMonth(Number(e.target.value))}
        className="border px-3 py-2 rounded-md text-sm"
      >
        {[
          "Jan","Feb","Mar","Apr","May","Jun",
          "Jul","Aug","Sep","Oct","Nov","Dec"
        ].map((m, i) => (
          <option key={i} value={i + 1}>
            {m}
          </option>
        ))}
      </select>

      {/* Year */}
      <select
        value={year}
        onChange={(e) => setYear(Number(e.target.value))}
        className="border px-3 py-2 rounded-md text-sm"
      >
        {[2024, 2025, 2026, 2027].map((y) => (
          <option key={y}>{y}</option>
        ))}
      </select>

    </div>
  );
}