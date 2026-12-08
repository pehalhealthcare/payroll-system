import { useMemo, useState } from "react";
import { Search, ChevronUp, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";

export default function ErpDataTable({
  columns = [],
  data = [],
  loading = false,
  searchPlaceholder = "Search...",
  emptyMessage = "No records found.",
  pageSize = 10,
  actions = null,
  onRowClick = null
}) {
  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState(null);
  const [sortDir, setSortDir] = useState("asc");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let rows = data || [];
    if (q) {
      rows = rows.filter((row) =>
        columns.some((col) => {
          const val = col.accessor ? col.accessor(row) : row[col.key];
          return String(val ?? "").toLowerCase().includes(q);
        })
      );
    }
    if (sortKey) {
      const col = columns.find((c) => c.key === sortKey);
      rows = [...rows].sort((a, b) => {
        const av = col?.accessor ? col.accessor(a) : a[sortKey];
        const bv = col?.accessor ? col.accessor(b) : b[sortKey];
        if (av == null) return 1;
        if (bv == null) return -1;
        if (typeof av === "number" && typeof bv === "number") {
          return sortDir === "asc" ? av - bv : bv - av;
        }
        return sortDir === "asc"
          ? String(av).localeCompare(String(bv))
          : String(bv).localeCompare(String(av));
      });
    }
    return rows;
  }, [data, search, sortKey, sortDir, columns]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (key) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
      <div className="p-3 sm:px-4 border-b border-[#e5ecf5] flex flex-wrap items-center justify-between gap-2.5 bg-white">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8293aa]" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={searchPlaceholder}
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#eef3fc] border border-blue-100 rounded-full focus:bg-white focus:outline-none focus:border-[#1d6ef5] transition"
          />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] font-semibold text-[#415777] bg-[#f4f7fb] border border-[#dce5f0] px-2 py-0.5 rounded">
            {filtered.length} {filtered.length === 1 ? "record" : "records"}
          </span>
          {actions}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-[#f4f8ff] text-slate-600 text-[10.5px] uppercase tracking-wider font-bold border-b border-slate-200/80">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  onClick={() => col.sortable !== false && toggleSort(col.key)}
                  className={`px-3.5 py-2.5 whitespace-nowrap ${col.sortable !== false ? "cursor-pointer select-none hover:text-[#0b2148]" : ""}`}
                >
                  <div className="flex items-center gap-1">
                    {col.label}
                    {sortKey === col.key &&
                      (sortDir === "asc" ? <ChevronUp size={13} /> : <ChevronDown size={13} />)}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#eef3f8]">
            {loading ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-10 text-center text-[#64748b]">
                  <div className="inline-flex items-center gap-2">
                    <span className="w-3.5 h-3.5 border-2 border-[#1261ed] border-t-transparent rounded-full animate-spin" />
                    <span>Loading records...</span>
                  </div>
                </td>
              </tr>
            ) : paginated.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-10 text-center text-[#8ea1b9]">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              paginated.map((row, idx) => (
                <tr
                  key={row._id || idx}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={`hover:bg-[#fbfdff] transition-colors ${onRowClick ? "cursor-pointer" : ""}`}
                >
                  {columns.map((col) => (
                    <td key={col.key} className="px-3.5 py-2.5 whitespace-nowrap text-[#334d70]">
                      {col.render ? col.render(row) : row[col.key] ?? "-"}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="px-3.5 py-2.5 border-t border-[#e5ecf5] bg-[#fbfdff] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748b]">
        <span>
          Showing <span className="font-semibold text-[#0b2148]">{filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1}</span> to{" "}
          <span className="font-semibold text-[#0b2148]">{Math.min(safePage * pageSize, filtered.length)}</span> of{" "}
          <span className="font-semibold text-[#0b2148]">{filtered.length}</span> entries
        </span>
        <div className="flex items-center gap-1.5">
          <button
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="p-1 rounded border border-[#dce6f1] bg-white disabled:opacity-40 hover:bg-slate-50 transition"
          >
            <ChevronLeft size={13} />
          </button>
          <span className="px-1.5 font-semibold text-[#0b2148]">
            Page {safePage} / {totalPages}
          </span>
          <button
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="p-1 rounded border border-[#dce6f1] bg-white disabled:opacity-40 hover:bg-slate-50 transition"
          >
            <ChevronRight size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}
