"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { Download, Info } from "lucide-react";
import { EASE_OUT_EXPO, SPRING_TACTILE, StaggerContainer, StaggerItem } from "@/components/MotionPrimitives";
import { SOURCE_LABELS } from "@/lib/types";

interface AnalyticsData {
  totalCases: number;
  topReactions: string[];
  matrix: Array<Record<string, string | number>>;
  seriousnessDistribution: Array<{ level: string; count: number }>;
  sourcePatterns: Array<{ source: string; total: number; serious: number }>;
  monthlyTrend: Array<{ month: string; total: number; serious: number; nonSerious: number }>;
}

const DARK_TOOLTIP = {
  backgroundColor: "rgba(9, 14, 23, 0.96)",
  border: "1px solid rgba(45, 212, 191, 0.25)",
  borderRadius: "10px",
  color: "#F1F5F9",
  fontSize: "12px",
  boxShadow: "0 16px 40px -12px rgba(0,0,0,0.85)",
};

export default function AnalyticsPage() {
  const prefersReduced = useReducedMotion();
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [sourceFilter, setSourceFilter] = useState("ALL");

  useEffect(() => {
    fetch(`/api/analytics?source=${sourceFilter}`)
      .then((r) => r.json())
      .then(setData);
  }, [sourceFilter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[10.5px] font-mono uppercase tracking-[0.16em] text-teal-400/90 mb-1">
            <span className="w-1.5 h-1.5 rounded-full bg-teal-400" />
            Signal Intelligence
          </div>
          <h1 className="text-[22px] sm:text-[26px] font-semibold text-slate-50 tracking-tight leading-tight">
            Safety Intelligence Analytics
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Medication-reaction co-occurrence signals, reporting velocity, and source-level seriousness patterns.
          </p>
        </div>

        <div className="flex items-center gap-2 no-print">
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="vs-input text-xs rounded-lg px-3 py-1.5 cursor-pointer"
          >
            <option value="ALL">All Sources</option>
            {Object.entries(SOURCE_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
          <motion.a
            whileHover={prefersReduced ? undefined : { y: -1, scale: 1.015 }}
            whileTap={prefersReduced ? undefined : { scaleX: 1.02, scaleY: 0.96 }}
            transition={SPRING_TACTILE}
            href="/api/cases/export"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#121D2D] hover:bg-[#17263B] border border-teal-400/35 text-teal-200 text-xs font-medium"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </motion.a>
        </div>
      </div>

      <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-teal-500/[0.06] border border-teal-400/20 text-xs text-slate-300">
        <Info className="w-4 h-4 text-teal-300 shrink-0 mt-0.5" />
        <p>
          <strong className="text-slate-100">Analytical Notice:</strong> Charts reflect{" "}
          <em className="text-teal-200">reported associations</em> across synthetic safety cases. Frequency alone does not establish medical causation or population incidence.
        </p>
      </div>

      {/* Luminescent Medication vs Reaction Matrix */}
      <div className="vs-panel rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-[15px] font-semibold text-slate-100">Medication × Reported Reaction Matrix</h2>
            <p className="text-[11px] text-slate-400 mt-0.5">Co-occurrence counts across top normalized INN & reaction terms</p>
          </div>
          <div className="flex items-center gap-2 text-[10px] font-mono text-slate-400">
            <span>Low</span>
            <span className="w-3.5 h-3.5 rounded bg-teal-500/15 border border-teal-400/20" />
            <span className="w-3.5 h-3.5 rounded bg-teal-500/40 border border-teal-400/40" />
            <span className="w-3.5 h-3.5 rounded bg-teal-400/85 border border-teal-200/60 shadow-[0_0_8px_rgba(45,212,191,0.5)]" />
            <span>High</span>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-500/15">
                <th className="py-2.5 pr-4 text-left text-[10.5px] font-mono uppercase tracking-wider text-slate-500">
                  Medication
                </th>
                {data?.topReactions.map((rx) => (
                  <th key={rx} className="py-2.5 px-3 text-center text-[11px] font-medium text-slate-300 whitespace-nowrap">
                    {rx}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-500/10">
              {data?.matrix.map((row, rowIdx) => (
                <tr key={String(row.medication)} className="hover:bg-slate-800/25 transition-colors">
                  <td className="py-2.5 pr-4 font-semibold text-slate-100 whitespace-nowrap">{row.medication}</td>
                  {data.topReactions.map((rx, colIdx) => {
                    const count = Number(row[rx] ?? 0);
                    const cellStyle =
                      count >= 5
                        ? "bg-teal-400 text-[#041216] font-bold shadow-[0_0_16px_-2px_rgba(45,212,191,0.55)]"
                        : count >= 3
                        ? "bg-teal-500/35 text-teal-100 border border-teal-400/40 font-semibold"
                        : count >= 1
                        ? "bg-teal-500/14 text-teal-200 border border-teal-400/20"
                        : "bg-[#080E17]/60 text-slate-600 border border-slate-500/10";
                    return (
                      <td key={rx} className="py-2 px-3 text-center">
                        <motion.span
                          initial={prefersReduced ? false : { opacity: 0, scale: 0.78 }}
                          animate={{ opacity: 1, scale: 1 }}
                          whileHover={prefersReduced ? undefined : { scale: 1.15 }}
                          transition={{
                            duration: 0.24,
                            delay: Math.min((rowIdx * 4 + colIdx) * 0.015, 0.35),
                            ease: EASE_OUT_EXPO,
                          }}
                          className={`inline-flex items-center justify-center min-w-[44px] h-8 rounded-lg font-mono text-[11.5px] tabular-nums cursor-default ${cellStyle}`}
                        >
                          {count}
                        </motion.span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom Analytical Charts */}
      <StaggerContainer className="grid grid-cols-1 lg:grid-cols-2 gap-4" stagger={0.08} delay={0.1}>
        <StaggerItem className="vs-panel rounded-2xl p-5">
          <h2 className="text-[15px] font-semibold text-slate-100">Monthly Reporting Velocity</h2>
          <p className="text-[11px] text-slate-400 mb-4">Stacked serious vs non-serious/unknown intake volume</p>
          <div className="h-[270px]">
            {data && (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.monthlyTrend} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#94A3B8", fontFamily: "var(--font-mono)" }} axisLine={{ stroke: "rgba(148,163,184,0.12)" }} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "#64748B", fontFamily: "var(--font-mono)" }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={DARK_TOOLTIP} cursor={{ fill: "rgba(20,184,166,0.06)" }} />
                  <Legend wrapperStyle={{ fontSize: "11px", color: "#CBD5E1" }} />
                  <Bar dataKey="nonSerious" name="Non-serious / Unknown" stackId="a" fill="#14B8A6" isAnimationActive={!prefersReduced} animationDuration={620} />
                  <Bar dataKey="serious" name="Serious" stackId="a" fill="#F43F5E" radius={[5, 5, 0, 0]} isAnimationActive={!prefersReduced} animationDuration={720} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </StaggerItem>

        <StaggerItem className="vs-panel rounded-2xl p-5">
          <h2 className="text-[15px] font-semibold text-slate-100">Source-Wise Reporting Patterns</h2>
          <p className="text-[11px] text-slate-400 mb-4">Total cases vs serious cases per reporting channel</p>
          <div className="h-[270px]">
            {data && (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.sourcePatterns} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" vertical={false} />
                  <XAxis
                    dataKey="source"
                    tickFormatter={(v) => SOURCE_LABELS[v] ?? v}
                    tick={{ fontSize: 10, fill: "#94A3B8" }}
                    axisLine={{ stroke: "rgba(148,163,184,0.12)" }}
                    tickLine={false}
                  />
                  <YAxis tick={{ fontSize: 11, fill: "#64748B", fontFamily: "var(--font-mono)" }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={DARK_TOOLTIP} cursor={{ fill: "rgba(20,184,166,0.06)" }} />
                  <Legend wrapperStyle={{ fontSize: "11px", color: "#CBD5E1" }} />
                  <Bar dataKey="total" name="Total Cases" fill="#38BDF8" radius={[4, 4, 0, 0]} isAnimationActive={!prefersReduced} animationDuration={620} />
                  <Bar dataKey="serious" name="Serious Cases" fill="#F43F5E" radius={[4, 4, 0, 0]} isAnimationActive={!prefersReduced} animationDuration={720} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </StaggerItem>
      </StaggerContainer>
    </div>
  );
}
