"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpDown, Download, Search } from "lucide-react";
import { SeriousnessBadge, StatusBadge } from "@/components/StatusBadge";
import { AnimatedNumber, EASE_OUT_EXPO, SPRING_TACTILE } from "@/components/MotionPrimitives";
import { CASE_STATUSES, SOURCE_LABELS, STATUS_LABELS, type SafetyCaseDTO } from "@/lib/types";
import { formatDate } from "@/lib/utils";

function CasesTableContent() {
  const searchParams = useSearchParams();
  const prefersReduced = useReducedMotion();
  const [cases, setCases] = useState<SafetyCaseDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get("search") ?? "");
  const [status, setStatus] = useState(searchParams.get("status") ?? "ALL");
  const [source, setSource] = useState(searchParams.get("source") ?? "ALL");
  const [seriousness, setSeriousness] = useState(searchParams.get("seriousness") ?? "ALL");
  const [sortBy, setSortBy] = useState("receivedDate");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  async function loadCases() {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (status !== "ALL") params.set("status", status);
      if (source !== "ALL") params.set("source", source);
      if (seriousness !== "ALL") params.set("seriousness", seriousness);
      params.set("sortBy", sortBy);
      params.set("sortDir", sortDir);
      const res = await fetch(`/api/cases?${params.toString()}`);
      const data = await res.json();
      setCases(data.cases ?? []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const t = setTimeout(loadCases, 150);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, status, source, seriousness, sortBy, sortDir]);

  function toggleSort(field: string) {
    if (sortBy === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortDir("asc");
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[10.5px] font-mono uppercase tracking-[0.16em] text-teal-400/90 mb-1">
            <span className="w-1.5 h-1.5 rounded-full bg-teal-400" />
            Lifecycle Repository
          </div>
          <h1 className="text-[22px] sm:text-[26px] font-semibold text-slate-50 tracking-tight leading-tight">
            Case Management Workspace
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            <span className="font-mono text-teal-300 font-medium">
              <AnimatedNumber value={cases.length} duration={0.4} />
            </span>{" "}
            safety reports matching active filters. Select any Case ID to inspect or advance workflow state.
          </p>
        </div>
        <motion.a
          whileHover={prefersReduced ? undefined : { y: -1, scale: 1.015 }}
          whileTap={prefersReduced ? undefined : { scaleX: 1.02, scaleY: 0.96 }}
          transition={SPRING_TACTILE}
          href="/api/cases/export"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#121D2D] hover:bg-[#17263B] border border-slate-500/25 hover:border-teal-400/35 text-xs font-medium text-slate-200 transition-colors"
        >
          <Download className="w-3.5 h-3.5 text-teal-300" />
          Export CSV
        </motion.a>
      </div>

      {/* Sleek Filter Bar */}
      <div className="vs-panel rounded-xl p-3 flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[220px] group">
          <Search className="w-3.5 h-3.5 text-slate-500 group-focus-within:text-teal-300 transition-colors absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by ID, medication, reaction, reporter..."
            className="vs-input w-full pl-8 pr-3 py-2 text-xs rounded-lg"
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="vs-input text-xs rounded-lg px-3 py-2 cursor-pointer"
        >
          <option value="ALL">All Statuses</option>
          {CASE_STATUSES.map((s) => (
            <option key={s} value={s}>{STATUS_LABELS[s]}</option>
          ))}
        </select>
        <select
          value={source}
          onChange={(e) => setSource(e.target.value)}
          className="vs-input text-xs rounded-lg px-3 py-2 cursor-pointer"
        >
          <option value="ALL">All Sources</option>
          {Object.entries(SOURCE_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
        <select
          value={seriousness}
          onChange={(e) => setSeriousness(e.target.value)}
          className="vs-input text-xs rounded-lg px-3 py-2 cursor-pointer"
        >
          <option value="ALL">All Seriousness</option>
          <option value="SERIOUS">Serious</option>
          <option value="NON_SERIOUS">Non-serious</option>
          <option value="UNKNOWN">Unknown</option>
        </select>
      </div>

      {/* Obsidian Command Table */}
      <div className="vs-panel rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#080E17]/90 border-b border-slate-500/15 text-slate-400">
              <tr>
                {[
                  { key: "caseNumber", label: "Case ID" },
                  { key: "suspectedMedication", label: "Medication" },
                  { key: "reportedReaction", label: "Reported Reaction" },
                  { key: "seriousness", label: "Seriousness" },
                  { key: "status", label: "Status" },
                ].map((col) => {
                  const active = sortBy === col.key;
                  return (
                    <th key={col.key} className="px-4 py-3 text-[10.5px] font-mono uppercase tracking-wider font-medium whitespace-nowrap">
                      <button
                        onClick={() => toggleSort(col.key)}
                        className={`inline-flex items-center gap-1.5 uppercase transition-colors ${
                          active ? "text-teal-300" : "hover:text-slate-200"
                        }`}
                      >
                        {col.label}
                        <ArrowUpDown
                          className={`w-3 h-3 transition-transform duration-200 ${
                            active
                              ? sortDir === "desc"
                                ? "text-teal-300 rotate-180"
                                : "text-teal-300"
                              : "text-slate-600"
                          }`}
                        />
                      </button>
                    </th>
                  );
                })}
                <th className="px-4 py-3 text-[10.5px] font-mono uppercase tracking-wider font-medium whitespace-nowrap">
                  Source
                </th>
                <th className="px-4 py-3 text-[10.5px] font-mono uppercase tracking-wider font-medium whitespace-nowrap">
                  <button
                    onClick={() => toggleSort("receivedDate")}
                    className={`inline-flex items-center gap-1.5 uppercase transition-colors ${
                      sortBy === "receivedDate" ? "text-teal-300" : "hover:text-slate-200"
                    }`}
                  >
                    Received
                    <ArrowUpDown
                      className={`w-3 h-3 transition-transform duration-200 ${
                        sortBy === "receivedDate"
                          ? sortDir === "desc"
                            ? "text-teal-300 rotate-180"
                            : "text-teal-300"
                          : "text-slate-600"
                      }`}
                    />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-500/10">
              {loading && cases.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-14 text-center text-slate-500 font-mono">
                    Loading safety cases...
                  </td>
                </tr>
              ) : cases.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-14 text-center text-slate-500">
                    No cases match your current search or filter criteria.
                  </td>
                </tr>
              ) : (
                cases.map((c, idx) => (
                  <motion.tr
                    key={c.id}
                    initial={prefersReduced || idx > 14 ? false : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.2,
                      delay: idx > 14 ? 0 : idx * 0.016,
                      ease: EASE_OUT_EXPO,
                    }}
                    className="hover:bg-teal-500/[0.05] transition-colors group"
                  >
                    <td className="px-4 py-3 whitespace-nowrap relative">
                      {c.seriousness === "SERIOUS" && (
                        <span className="absolute left-0 top-2 bottom-2 w-[2px] rounded-r bg-rose-400/80" />
                      )}
                      <Link
                        href={`/cases/${c.id}`}
                        className="font-mono font-medium text-teal-300 group-hover:text-teal-200 group-hover:underline"
                      >
                        {c.caseNumber}
                      </Link>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-100">{c.suspectedMedication}</td>
                    <td className="px-4 py-3 text-slate-300">{c.reportedReaction}</td>
                    <td className="px-4 py-3"><SeriousnessBadge level={c.seriousness} /></td>
                    <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
                    <td className="px-4 py-3 text-slate-400 whitespace-nowrap">
                      {SOURCE_LABELS[c.source] ?? c.source}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-400 whitespace-nowrap tabular-nums">
                      {formatDate(c.receivedDate)}
                    </td>
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default function CasesPage() {
  return (
    <Suspense fallback={<div className="p-8 text-xs font-mono text-slate-500">Loading workspace...</div>}>
      <CasesTableContent />
    </Suspense>
  );
}
