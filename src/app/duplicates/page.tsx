"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CheckCircle2, Copy, GitBranch, GitCompareArrows, RefreshCw, ShieldAlert } from "lucide-react";
import { SeriousnessBadge, StatusBadge } from "@/components/StatusBadge";
import {
  AnimatedNumber,
  EASE_OUT_EXPO,
  SPRING_SNAPPY,
  SimilarityArcGauge,
  SuccessBurst,
  TactileButton,
} from "@/components/MotionPrimitives";
import type { SafetyCaseDTO } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { useToast } from "@/components/Toast";

interface DuplicateMatchDTO {
  id: string;
  score: number;
  status: string;
  reasons: string[];
  caseA: SafetyCaseDTO;
  caseB: SafetyCaseDTO;
}

export default function DuplicatesPage() {
  const { toast } = useToast();
  const prefersReduced = useReducedMotion();
  const [matches, setMatches] = useState<DuplicateMatchDTO[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState("OPEN");
  const [loading, setLoading] = useState(true);
  const [resolveBurst, setResolveBurst] = useState(false);

  async function loadMatches() {
    setLoading(true);
    try {
      const res = await fetch(`/api/duplicates?status=${statusFilter}`);
      const data = await res.json();
      setMatches(data.matches ?? []);
      if (data.matches?.length > 0 && !selectedId) {
        setSelectedId(data.matches[0].id);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setSelectedId(null);
    loadMatches();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const selected = matches.find((m) => m.id === selectedId) ?? matches[0] ?? null;

  async function resolve(disposition: "CONFIRMED_NEW" | "SUSPECTED_DUPLICATE" | "FOLLOW_UP") {
    if (!selected) return;
    const res = await fetch(`/api/duplicates/${selected.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ disposition }),
    });
    if (res.ok) {
      setResolveBurst(true);
      setTimeout(() => setResolveBurst(false), 600);
      toast(`Pair marked as ${disposition.replace(/_/g, " ")}. Neither report was deleted.`, "success");
      setTimeout(() => {
        setSelectedId(null);
        loadMatches();
      }, 220);
    } else {
      toast("Failed to update disposition.", "error");
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[10.5px] font-mono uppercase tracking-[0.16em] text-cyan-400/90 mb-1">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
            Entity Resolution Engine
          </div>
          <h1 className="text-[22px] sm:text-[26px] font-semibold text-slate-50 tracking-tight leading-tight">
            Intelligent Duplicate Detection
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Side-by-side comparison of candidate pairs scored by normalized drug/reaction similarity, dates, and demographics.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="vs-input text-xs rounded-lg px-3 py-1.5 cursor-pointer"
          >
            <option value="OPEN">Open Matches</option>
            <option value="SUSPECTED_DUPLICATE">Suspected Duplicates</option>
            <option value="FOLLOW_UP">Follow-up Reports</option>
            <option value="CONFIRMED_NEW">Confirmed New</option>
            <option value="ALL">All Pairs</option>
          </select>
          <TactileButton
            subtle
            onClick={loadMatches}
            className="p-2 rounded-lg vs-input text-slate-300 hover:text-teal-300"
            aria-label="Refresh duplicate pairs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-teal-300" : ""}`} />
          </TactileButton>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Signal Queue */}
        <div className="lg:col-span-4 vs-panel rounded-2xl overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-slate-500/15 bg-[#080E17]/70 text-xs font-semibold text-slate-200 flex items-center justify-between">
            <span>Candidate Pairs</span>
            <span className="font-mono text-[11px] text-teal-300 px-2 py-0.5 rounded bg-teal-500/12 border border-teal-400/25">
              <AnimatedNumber value={matches.length} duration={0.4} />
            </span>
          </div>
          <div className="divide-y divide-slate-500/10 max-h-[640px] overflow-y-auto relative">
            {matches.map((m, idx) => {
              const isSelected = selected?.id === m.id;
              const highRisk = m.score >= 85;
              return (
                <motion.button
                  key={m.id}
                  initial={prefersReduced ? false : { opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{
                    duration: 0.22,
                    delay: Math.min(idx * 0.025, 0.2),
                    ease: EASE_OUT_EXPO,
                  }}
                  onClick={() => setSelectedId(m.id)}
                  className="relative w-full text-left px-4 py-3.5 transition-colors hover:bg-slate-800/35"
                >
                  {isSelected && (
                    <motion.span
                      layoutId="dup-active-indicator"
                      transition={SPRING_SNAPPY}
                      className="pointer-events-none absolute inset-0 bg-teal-500/10 border-l-2 border-teal-400"
                    />
                  )}
                  <div className="relative z-10">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11.5px] font-semibold text-slate-100">
                        {m.caseA.caseNumber} <span className="text-slate-600">↔</span> {m.caseB.caseNumber}
                      </span>
                      <span
                        className={`text-[10.5px] font-mono font-semibold px-2 py-0.5 rounded-md border tabular-nums ${
                          highRisk
                            ? "bg-rose-500/14 text-rose-300 border-rose-400/30"
                            : "bg-amber-500/12 text-amber-300 border-amber-400/28"
                        }`}
                      >
                        {m.score.toFixed(1)}%
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1.5 truncate">
                      <span className="text-slate-300">{m.caseA.normalizedMedication}</span> · {m.caseA.reportedReaction}
                    </div>
                  </div>
                </motion.button>
              );
            })}
            {matches.length === 0 && (
              <div className="p-10 text-center text-xs text-slate-500">
                No duplicate pairs in this status queue.
              </div>
            )}
          </div>
        </div>

        {/* Side-by-Side Comparison Arena */}
        <div className="lg:col-span-8 vs-panel rounded-2xl p-5">
          <AnimatePresence mode="wait">
            {!selected ? (
              <motion.div
                key="dup-empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="py-24 text-center text-slate-500"
              >
                <GitCompareArrows className="w-9 h-9 mx-auto mb-3 text-slate-600" />
                <p className="text-xs">Select a flagged candidate pair on the left to inspect differences.</p>
              </motion.div>
            ) : (
              <motion.div
                key={selected.id}
                initial={prefersReduced ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
                transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
                className="space-y-5"
              >
                {/* Hero Score Banner */}
                <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-[#080E17]/85 border border-slate-500/16">
                  <div className="flex items-center gap-4">
                    <SimilarityArcGauge score={selected.score} size={82} strokeWidth={6} />
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-slate-100">
                          Composite Similarity:{" "}
                          <span className="font-mono text-teal-300">
                            <AnimatedNumber value={selected.score} decimals={1} suffix="%" duration={0.55} />
                          </span>
                        </span>
                        <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-600/40">
                          {selected.status.replace(/_/g, " ")}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {selected.reasons.map((r, i) => (
                          <motion.span
                            key={`${selected.id}-r-${i}`}
                            initial={prefersReduced ? false : { opacity: 0, scale: 0.92 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ duration: 0.2, delay: Math.min(i * 0.04, 0.2), ease: EASE_OUT_EXPO }}
                            className="text-[11px] bg-teal-500/10 text-teal-200 border border-teal-400/25 px-2.5 py-0.5 rounded-md"
                          >
                            {r}
                          </motion.span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Comparison Diff Matrix */}
                <div className="overflow-x-auto rounded-xl border border-slate-500/15">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-500/15 bg-[#080E17]/90 text-left">
                        <th className="py-2.5 px-3.5 text-[10.5px] font-mono uppercase tracking-wider text-slate-500 w-36">
                          Attribute
                        </th>
                        <th className="py-2.5 px-3.5 font-semibold text-slate-200">
                          <Link href={`/cases/${selected.caseA.id}`} className="font-mono text-teal-300 hover:underline">
                            {selected.caseA.caseNumber}
                          </Link>
                          <span className="text-slate-500 font-normal ml-1.5">Reference</span>
                        </th>
                        <th className="py-2.5 px-3.5 font-semibold text-slate-200 bg-teal-500/[0.04]">
                          <Link href={`/cases/${selected.caseB.id}`} className="font-mono text-teal-300 hover:underline">
                            {selected.caseB.caseNumber}
                          </Link>
                          <span className="text-slate-500 font-normal ml-1.5">Candidate</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-500/10">
                      {[
                        { label: "Medication", a: selected.caseA.suspectedMedication, b: selected.caseB.suspectedMedication },
                        { label: "Normalized Med", a: selected.caseA.normalizedMedication, b: selected.caseB.normalizedMedication },
                        { label: "Reaction", a: selected.caseA.reportedReaction, b: selected.caseB.reportedReaction },
                        { label: "Event Date", a: formatDate(selected.caseA.eventDate), b: formatDate(selected.caseB.eventDate) },
                        { label: "Patient Age", a: selected.caseA.patientAge ?? "Not reported", b: selected.caseB.patientAge ?? "Not reported" },
                        { label: "Patient Gender", a: selected.caseA.patientGender ?? "Not reported", b: selected.caseB.patientGender ?? "Not reported" },
                        { label: "Reporter", a: selected.caseA.reporterName ?? "Not reported", b: selected.caseB.reporterName ?? "Not reported" },
                        { label: "Country", a: selected.caseA.country ?? "Not reported", b: selected.caseB.country ?? "Not reported" },
                      ].map((row) => {
                        const matchesExact = String(row.a).toLowerCase() === String(row.b).toLowerCase();
                        return (
                          <tr key={row.label} className="hover:bg-slate-800/25 transition-colors">
                            <td className="py-2.5 px-3.5 text-slate-400 font-medium">{row.label}</td>
                            <td className="py-2.5 px-3.5 text-slate-200">{row.a}</td>
                            <td
                              className={`py-2.5 px-3.5 transition-colors ${
                                matchesExact
                                  ? "bg-teal-500/10 text-teal-200 font-medium"
                                  : "text-slate-300 bg-teal-500/[0.02]"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span>{row.b}</span>
                                {matchesExact && (
                                  <span className="text-[9px] font-mono uppercase tracking-wider text-teal-400">
                                    Match
                                  </span>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                      <tr>
                        <td className="py-2.5 px-3.5 text-slate-400 font-medium">Status</td>
                        <td className="py-2.5 px-3.5"><StatusBadge status={selected.caseA.status} /></td>
                        <td className="py-2.5 px-3.5 bg-teal-500/[0.02]"><StatusBadge status={selected.caseB.status} /></td>
                      </tr>
                      <tr>
                        <td className="py-2.5 px-3.5 text-slate-400 font-medium">Seriousness</td>
                        <td className="py-2.5 px-3.5"><SeriousnessBadge level={selected.caseA.seriousness} /></td>
                        <td className="py-2.5 px-3.5 bg-teal-500/[0.02]"><SeriousnessBadge level={selected.caseB.seriousness} /></td>
                      </tr>
                      <tr>
                        <td className="py-3 px-3.5 text-slate-400 font-medium align-top">Narrative</td>
                        <td className="py-3 px-3.5 text-slate-400 leading-relaxed">{selected.caseA.rawNarrative}</td>
                        <td className="py-3 px-3.5 text-slate-400 leading-relaxed bg-teal-500/[0.02]">{selected.caseB.rawNarrative}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Action Governance Bar */}
                <div className="pt-2 flex flex-wrap items-center justify-between gap-3 relative">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                    <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                    Safety reports are never automatically deleted or merged.
                  </div>
                  <div className="flex flex-wrap gap-2 relative">
                    <SuccessBurst active={resolveBurst} />
                    <TactileButton
                      subtle
                      onClick={() => resolve("CONFIRMED_NEW")}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0D1522] hover:bg-[#142032] border border-slate-500/25 text-xs font-medium text-slate-200"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      Distinct / New
                    </TactileButton>
                    <TactileButton
                      subtle
                      onClick={() => resolve("FOLLOW_UP")}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500/12 hover:bg-sky-500/20 border border-sky-400/30 text-xs font-medium text-sky-200"
                    >
                      <GitBranch className="w-3.5 h-3.5" />
                      Mark Follow-up
                    </TactileButton>
                    <TactileButton
                      windUp
                      onClick={() => resolve("SUSPECTED_DUPLICATE")}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-400 hover:to-cyan-400 text-[#041216] text-xs font-semibold shadow-[0_0_20px_-6px_rgba(20,184,166,0.55)]"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Confirm Duplicate
                    </TactileButton>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
