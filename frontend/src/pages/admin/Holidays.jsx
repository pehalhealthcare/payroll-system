import { useEffect, useState } from "react";
import Layout from "../../components/layout/Layout";
import API from "../../services/api";
import dayjs from "dayjs";

export default function Holidays() {
    const [data, setData] = useState([]);
    const [view, setView] = useState("month"); // 🔥 month/week
    const [current, setCurrent] = useState(dayjs());
    const [selectedDate, setSelectedDate] = useState(null);
    const [name, setName] = useState("");

    const fetch = async () => {
        const res = await API.get("/holidays");
        setData(res.data);
    };

    useEffect(() => {
        fetch();
    }, []);

    // ===================== HELPERS =====================
    const isHoliday = (date) => {
        return data.find(
            (h) =>
                dayjs(h.date).format("YYYY-MM-DD") ===
                date.format("YYYY-MM-DD")
        );
    };

    const isToday = (date) =>
        dayjs().format("YYYY-MM-DD") === date.format("YYYY-MM-DD");

    const isSunday = (date) => date.day() === 0;

    // ===================== DAYS =====================
    let days = [];

    if (view === "month") {
        const startDay = current.startOf("month").day();
        const daysInMonth = current.daysInMonth();

        for (let i = 0; i < startDay; i++) days.push(null);
        for (let i = 1; i <= daysInMonth; i++) {
            days.push(current.date(i));
        }
    } else {
        const start = current.startOf("week");
        for (let i = 0; i < 7; i++) {
            days.push(start.add(i, "day"));
        }
    }

    // ===================== ACTIONS =====================
    const createHoliday = async () => {
        if (!name || !selectedDate) return;

        await API.post("/holidays", {
            name,
            date: selectedDate.format("YYYY-MM-DD"),
        });

        setName("");
        setSelectedDate(null);
        fetch();
    };

    const removeHoliday = async (id) => {
        await API.delete(`/holidays/${id}`);
        fetch();
    };

    // ===================== UI =====================
    return (
        <Layout>
            <div className="space-y-6">

                {/* 🔥 HEADER */}
                <div className="flex justify-between items-center flex-wrap gap-3">

                    <div>
                        <h2 className="text-lg font-semibold text-slate-800">
                            Smart Calendar
                        </h2>
                        <p className="text-sm text-gray-500">
                            Holidays + Weekly view + Smart UX
                        </p>
                        <p className="text-xs text-gray-400 text-center">
                            Click any date to add holiday
                        </p>
                    </div>

                    {/* VIEW SWITCH */}
                    <div className="flex bg-gray-100 rounded-lg p-1 text-sm">
                        <button
                            onClick={() => setView("month")}
                            className={`px-3 py-1 rounded ${view === "month" ? "bg-white shadow" : ""
                                }`}
                        >
                            Month
                        </button>
                        <button
                            onClick={() => setView("week")}
                            className={`px-3 py-1 rounded ${view === "week" ? "bg-white shadow" : ""
                                }`}
                        >
                            Week
                        </button>
                    </div>

                </div>

                {/* 🔥 LEGEND */}
                <div className="flex gap-4 text-xs text-gray-600">
                    <Legend color="bg-blue-500" label="Today" />
                    <Legend color="bg-green-500" label="Holiday" />
                    <Legend color="bg-red-500" label="Sunday" />
                </div>

                {/* 🔥 CALENDAR */}
                <div className="bg-white rounded-2xl shadow border p-6">

                    {/* NAV */}
                    <div className="flex justify-between items-center mb-6">

                        <button
                            onClick={() =>
                                setCurrent(
                                    view === "month"
                                        ? current.subtract(1, "month")
                                        : current.subtract(1, "week")
                                )
                            }
                            className="px-3 py-1 border rounded"
                        >
                            ←
                        </button>

                        <h2 className="text-lg font-semibold">
                            {current.format("MMMM YYYY")}
                        </h2>

                        <button
                            onClick={() =>
                                setCurrent(
                                    view === "month"
                                        ? current.add(1, "month")
                                        : current.add(1, "week")
                                )
                            }
                            className="px-3 py-1 border rounded"
                        >
                            →
                        </button>

                    </div>

                    {/* DAYS HEADER */}
                    <div className="grid grid-cols-7 text-center text-xs text-gray-400 mb-2">
                        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                            <div key={d}>{d}</div>
                        ))}
                    </div>

                    {/* GRID */}
                    <div className="grid grid-cols-7 gap-2">

                        {days.map((d, i) => {

                            if (!d) return <div key={i}></div>;

                            const holiday = isHoliday(d);

                            return (
                                <div
                                    key={i}
                                    onClick={() => setSelectedDate(d)}
                                    className={`
                    h-24 p-2 rounded-xl border cursor-pointer transition
                    hover:shadow-md
                    ${isToday(d) ? "bg-blue-50 border-blue-400" : ""}
                    ${holiday ? "bg-green-50 border-green-400" : ""}
                    ${isSunday(d) ? "bg-red-50" : ""}
                  `}
                                >

                                    <div className="font-semibold text-sm">
                                        {d.date()}
                                    </div>

                                    {/* 🔥 HOLIDAY */}
                                    {holiday && (
                                        <div className="mt-1 text-[10px] bg-green-600 text-white px-1 rounded flex justify-between items-center">

                                            <span className="truncate">{holiday.name}</span>

                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation(); // 🔥 important
                                                    removeHoliday(holiday._id);
                                                }}
                                                className="ml-1 text-xs"
                                            >
                                                ✕
                                            </button>

                                        </div>
                                    )}

                                    {/* 🔥 AUTO SUNDAY */}
                                    {isSunday(d) && !holiday && (
                                        <div className="text-[10px] text-red-500 mt-1">
                                            Sunday
                                        </div>
                                    )}

                                </div>
                            );
                        })}

                    </div>

                </div>

                {/* 🔥 MODAL */}
                {selectedDate && (
                    <div className="fixed inset-0 bg-black/40 flex items-center justify-center">

                        <div className="bg-white p-6 rounded-xl w-80">

                            <h3 className="font-semibold mb-3">
                                Add Holiday
                            </h3>

                            <p className="text-sm mb-3">
                                {selectedDate.format("DD MMM YYYY")}
                            </p>

                            <input
                                placeholder="Holiday name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="w-full border p-2 mb-3"
                            />

                            <div className="flex justify-end gap-2">

                                <button
                                    onClick={() => setSelectedDate(null)}
                                    className="border px-3 py-1 rounded"
                                >
                                    Cancel
                                </button>

                                <button
                                    onClick={createHoliday}
                                    className="bg-gradient-to-r from-[#1d6ef5] to-[#0e57d5] text-white hover:brightness-110 shadow-sm px-4 py-2 rounded"
                                >
                                    Save
                                </button>

                            </div>

                        </div>

                    </div>
                )}

            </div>
        </Layout>
    );
}

// 🔥 LEGEND COMPONENT
function Legend({ color, label }) {
    return (
        <div className="flex items-center gap-2">
            <div className={`w-3 h-3 rounded ${color}`} />
            <span>{label}</span>
        </div>
    );
}