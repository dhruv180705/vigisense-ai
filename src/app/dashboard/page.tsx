"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  ChevronRight,
  Clock,
  FilePlus2,
  FolderKanban,
  GitCompareArrows,
  Layers,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { StatusBadge, SeriousnessBadge } from "@/components/StatusBadge";
import {
  AnimatedNumber,
  EASE_OUT_EXPO,
  MiniRadialRing,
  SPRING_SNAPPY,
  SPRING_TACTILE,
  SpotlightCard,
  StaggerContainer,
  StaggerItem,
  TactileButton,
} from "@/components/MotionPrimitives";
import { SOURCE_LABELS, type SafetyCaseDTO } from "@/lib/types";
import { formatDateTime } from "@/lib/utils";

interface DashboardData {
  metrics: {
    total: number;
    pendingReview: number;
    seriousCount: number;
    suspectedDuplicates: number;
    approvedCount: number;
  };
  trends: Array<{ month: string; total: number; serious: number }>;
  statusDistribution: Array<{ status: string; count: number }>;
  medicationFrequency: Array<{ medication: string; count: number }>;
  sourceDistribution: Array<{ source: string; count: number }>;
  attentionQueue: SafetyCaseDTO[];
  recentActivity: Array<{
    id: string;
    caseId: string;
    caseNumber: string;
    medication: string;
    action: string;
    actor: string;
    details: string;
    createdAt: string;
  }>;
}

const DONUT_COLORS = ["#2DD4BF", "#38BDF8", "#818CF8", "#F59E0B", "#F43F5E", "#64748B"];

const DARK_TOOLTIP_STYLE = {
  backgroundColor: "rgba(9, 14, 23, 0.96)",
  border: "1px solid rgba(45, 212, 191, 0.28)",
  borderRadius: "10px",
  color: "#F1F5F9",
  fontSize: "12px",
  boxShadow: "0 16px 40px -12px rgba(0,0,0,0.85)",
};

export default function DashboardPage() {
  const prefersReduced = useReducedMotion();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [sourceFilter, setSourceFilter] = useState("ALL");
  const [seriousnessFilter, setSeriousnessFilter] = useState("ALL");
  const [chartMode, setChartMode] = useState<"area" | "bar">("area");

  async function loadDashboard() {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (sourceFilter !== "ALL") params.set("source", sourceFilter);
      if (seriousnessFilter !== "ALL") params.set("seriousness", seriousnessFilter);
      const res = await fetch(`/api/dashboard?${params.toString()}`);
      const json = await res.json();
      setData(json);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceFilter, seriousnessFilter]);

  const total = data?.metrics.total ?? 0;
  const seriousPct = total > 0 ? ((data?.metrics.seriousCount ?? 0) / total) * 100 : 0;
  const approvedPct = total > 0 ? ((data?.metrics.approvedCount ?? 0) / total) * 100 : 0;
  const pendingPct = total > 0 ? ((data?.metrics.pendingReview ?? 0) / total) * 100 : 0;

  const statusCount = (s: string) =>
    data?.statusDistribution.find((item) => item.status === s)?.count ?? 0;
  const pendingTotal = Math.max(1, data?.metrics.pendingReview ?? 1);
  const dupCount = data?.metrics.suspectedDuplicates ?? 0;
  const litSegments = Math.min(10, Math.max(dupCount > 0 ? 1 : 0, Math.round((dupCount / 22) * 10)));

  return (
    <div className="space-y-4">
      {/* Compact Operational Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[10.5px] font-mono uppercase tracking-[0.16em] text-teal-400/90 mb-1">
            <span className="w-1.5 h-1.5 rounded-full bg-teal-400" />
            Operational Workspace
          </div>
          <h1 className="text-[22px] sm:text-[26px] font-semibold text-slate-50 tracking-tight leading-tight">
            Safety Operations Command Centre
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Live triage, workflow queues, and safety signals computed directly from stored cases.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="vs-input text-xs rounded-lg px-3 py-1.5 cursor-pointer"
            aria-label="Filter by source"
          >
            <option value="ALL">All Sources</option>
            {Object.entries(SOURCE_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <select
            value={seriousnessFilter}
            onChange={(e) => setSeriousnessFilter(e.target.value)}
            className="vs-input text-xs rounded-lg px-3 py-1.5 cursor-pointer"
            aria-label="Filter by seriousness"
          >
            <option value="ALL">All Seriousness</option>
            <option value="SERIOUS">Serious Only</option>
            <option value="NON_SERIOUS">Non-serious</option>
            <option value="UNKNOWN">Unknown</option>
          </select>
          <TactileButton
            subtle
            onClick={loadDashboard}
            className="p-2 rounded-lg vs-input text-slate-300 hover:text-teal-300 hover:border-teal-400/35"
            title="Refresh metrics"
            aria-label="Refresh metrics"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-teal-300" : ""}`} />
          </TactileButton>
          <motion.div
            whileHover={prefersReduced ? undefined : { y: -1, scale: 1.015 }}
            whileTap={prefersReduced ? undefined : { scaleX: 1.025, scaleY: 0.96 }}
            transition={SPRING_TACTILE}
          >
            <Link
              href="/intake"
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#2DD4BF] hover:bg-[#5EEAD4] text-[#041216] text-xs font-semibold shadow-[0_0_20px_-6px_rgba(45,212,191,0.55)] transition-colors"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              New AI Intake
            </Link>
          </motion.div>
        </div>
      </div>

      {/* 5 Bespoke Metric Instruments (8px Grid) */}
      <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4" stagger={0.045}>
        <StaggerItem>
          <Link href="/cases" className="block">
            <SpotlightCard className="rounded-2xl p-4 flex flex-col justify-between h-[120px] group">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[11px] font-medium text-slate-400 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-teal-400" />
                    Total Reports
                  </div>
                  <div className="text-[26px] font-mono font-semibold tracking-tight text-slate-50 leading-none mt-2">
                    {data ? <AnimatedNumber value={data.metrics.total} duration={0.6} /> : "—"}
                  </div>
                </div>
                <span className="text-[10px] font-mono text-teal-300 bg-teal-500/12 border border-teal-400/25 px-1.5 py-0.5 rounded">
                  {data?.trends.length ?? 0} mo
                </span>
              </div>
              <div className="h-[30px] w-full -mx-1">
                {data && data.trends.length > 0 && (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.trends} margin={{ top: 2, right: 2, left: 2, bottom: 0 }}>
                      <defs>
                        <linearGradient id="sparkTeal" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#2DD4BF" stopOpacity={0.42} />
                          <stop offset="100%" stopColor="#2DD4BF" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <Area
                        type="monotone"
                        dataKey="total"
                        stroke="#2DD4BF"
                        strokeWidth={1.75}
                        fill="url(#sparkTeal)"
                        isAnimationActive={!prefersReduced}
                        animationDuration={620}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </SpotlightCard>
          </Link>
        </StaggerItem>

        <StaggerItem>
          <Link href="/cases?status=UNDER_REVIEW" className="block">
            <SpotlightCard className="rounded-2xl p-4 flex flex-col justify-between h-[120px] group">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[11px] font-medium text-slate-400 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-amber-400" />
                    Pending Review
                  </div>
                  <div className="text-[26px] font-mono font-semibold tracking-tight text-amber-300 leading-none mt-2">
                    {data ? <AnimatedNumber value={data.metrics.pendingReview} duration={0.6} /> : "—"}
                  </div>
                </div>
                <span className="text-[10px] font-mono text-amber-300 bg-amber-500/12 border border-amber-400/25 px-1.5 py-0.5 rounded">
                  {Math.round(pendingPct)}%
                </span>
              </div>
              <div className="space-y-1">
                <div className="flex h-2 rounded-full overflow-hidden bg-slate-800/80 gap-[2px]">
                  <motion.span
                    initial={prefersReduced ? false : { width: 0 }}
                    animate={{ width: `${(statusCount("RECEIVED") / pendingTotal) * 100}%` }}
                    transition={{ duration: 0.6, ease: EASE_OUT_EXPO }}
                    className="bg-slate-400 h-full"
                  />
                  <motion.span
                    initial={prefersReduced ? false : { width: 0 }}
                    animate={{ width: `${(statusCount("EXTRACTED") / pendingTotal) * 100}%` }}
                    transition={{ duration: 0.6, delay: 0.05, ease: EASE_OUT_EXPO }}
                    className="bg-sky-400 h-full"
                  />
                  <motion.span
                    initial={prefersReduced ? false : { width: 0 }}
                    animate={{ width: `${(statusCount("UNDER_REVIEW") / pendingTotal) * 100}%` }}
                    transition={{ duration: 0.6, delay: 0.1, ease: EASE_OUT_EXPO }}
                    className="bg-amber-400 h-full"
                  />
                  <motion.span
                    initial={prefersReduced ? false : { width: 0 }}
                    animate={{ width: `${(statusCount("FOLLOW_UP_REQUIRED") / pendingTotal) * 100}%` }}
                    transition={{ duration: 0.6, delay: 0.15, ease: EASE_OUT_EXPO }}
                    className="bg-rose-400 h-full"
                  />
                </div>
                <div className="flex justify-between text-[9.5px] font-mono text-slate-500">
                  <span>Rcv {statusCount("RECEIVED")}</span>
                  <span>Rev {statusCount("UNDER_REVIEW")}</span>
                  <span>F/U {statusCount("FOLLOW_UP_REQUIRED")}</span>
                </div>
              </div>
            </SpotlightCard>
          </Link>
        </StaggerItem>

        <StaggerItem>
          <Link href="/cases?seriousness=SERIOUS" className="block">
            <SpotlightCard className="rounded-2xl p-4 flex flex-col justify-between h-[120px] group">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[11px] font-medium text-slate-400 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                    Serious Cases
                  </div>
                  <div className="text-[26px] font-mono font-semibold tracking-tight text-rose-300 leading-none mt-2">
                    {data ? <AnimatedNumber value={data.metrics.seriousCount} duration={0.6} /> : "—"}
                  </div>
                </div>
                <MiniRadialRing percentage={seriousPct} size={44} strokeWidth={4} color="#F43F5E" />
              </div>
              <div className="text-[10.5px] text-slate-400 flex items-center justify-between">
                <span>Share of intake</span>
                <span className="font-mono text-rose-300">{seriousPct.toFixed(1)}%</span>
              </div>
            </SpotlightCard>
          </Link>
        </StaggerItem>

        <StaggerItem>
          <Link href="/duplicates" className="block">
            <SpotlightCard className="rounded-2xl p-4 flex flex-col justify-between h-[120px] group">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[11px] font-medium text-slate-400 flex items-center gap-1.5">
                    <GitCompareArrows className="w-3.5 h-3.5 text-teal-300" />
                    Duplicate Pairs
                  </div>
                  <div className="text-[26px] font-mono font-semibold tracking-tight text-teal-300 leading-none mt-2">
                    {data ? <AnimatedNumber value={data.metrics.suspectedDuplicates} duration={0.6} /> : "—"}
                  </div>
                </div>
                <span className="text-[10px] font-mono text-teal-300 bg-teal-500/12 border border-teal-400/25 px-1.5 py-0.5 rounded">
                  OPEN
                </span>
              </div>
              <div className="space-y-1">
                <div className="flex items-end gap-1 h-4">
                  {Array.from({ length: 10 }).map((_, i) => {
                    const active = i < litSegments;
                    return (
                      <motion.span
                        key={i}
                        initial={prefersReduced ? false : { scaleY: 0.2, opacity: 0.3 }}
                        animate={{ scaleY: 1, opacity: 1 }}
                        transition={{ duration: 0.32, delay: i * 0.025, ease: EASE_OUT_EXPO }}
                        style={{ height: `${38 + i * 6}%`, transformOrigin: "bottom" }}
                        className={`flex-1 rounded-[2px] ${
                          active ? (i >= 7 ? "bg-amber-400" : "bg-teal-400") : "bg-slate-800"
                        }`}
                      />
                    );
                  })}
                </div>
                <div className="text-[9.5px] font-mono text-slate-500 flex justify-between">
                  <span>Score ≥ 62%</span>
                  <span className="text-teal-300">Resolve →</span>
                </div>
              </div>
            </SpotlightCard>
          </Link>
        </StaggerItem>

        <StaggerItem>
          <Link href="/cases?status=APPROVED" className="block">
            <SpotlightCard className="rounded-2xl p-4 flex flex-col justify-between h-[120px] group">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[11px] font-medium text-slate-400 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    Approved Cases
                  </div>
                  <div className="text-[26px] font-mono font-semibold tracking-tight text-emerald-300 leading-none mt-2">
                    {data ? <AnimatedNumber value={data.metrics.approvedCount} duration={0.6} /> : "—"}
                  </div>
                </div>
                <MiniRadialRing percentage={approvedPct} size={44} strokeWidth={4} color="#2DD4BF" />
              </div>
              <div className="text-[10.5px] text-slate-400 flex items-center justify-between">
                <span>Clearance rate</span>
                <span className="font-mono text-emerald-300">{approvedPct.toFixed(1)}%</span>
              </div>
            </SpotlightCard>
          </Link>
        </StaggerItem>
      </StaggerContainer>

      {/* Refined Asymmetric Operational Workspace (7 / 5 split) */}
      <StaggerContainer className="grid grid-cols-1 lg:grid-cols-12 gap-4" stagger={0.07} delay={0.06}>
        {/* Left (7 cols): Quick Operations Launchpad + Compact Velocity Chart */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          {/* Immediate Workflow Access Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { href: "/intake", label: "AI Case Intake", desc: "Extract narrative", icon: FilePlus2, accent: "text-teal-300" },
              { href: "/duplicates", label: "Duplicate Arena", desc: `${dupCount} open pairs`, icon: GitCompareArrows, accent: "text-cyan-300" },
              { href: "/cases", label: "Case Repository", desc: `${total} records`, icon: FolderKanban, accent: "text-sky-300" },
              { href: "/analytics", label: "Safety Matrix", desc: "Drug × reaction", icon: BarChart3, accent: "text-amber-300" },
            ].map((wf) => {
              const Icon = wf.icon;
              return (
                <Link key={wf.href} href={wf.href} className="block">
                  <SpotlightCard className="rounded-xl p-3.5 group h-full">
                    <div className="flex items-center justify-between mb-2">
                      <Icon className={`w-4 h-4 ${wf.accent}`} />
                      <ChevronRight className="w-3.5 h-3.5 text-slate-600 group-hover:text-teal-300 group-hover:translate-x-0.5 transition-all" />
                    </div>
                    <div className="text-xs font-semibold text-slate-100">{wf.label}</div>
                    <div className="text-[10.5px] font-mono text-slate-500 mt-0.5">{wf.desc}</div>
                  </SpotlightCard>
                </Link>
              );
            })}
          </div>

          {/* Balanced, Right-Sized Velocity Chart */}
          <StaggerItem className="vs-panel rounded-2xl p-5 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div>
                <h2 className="text-[14px] font-semibold text-slate-100 tracking-tight">
                  Adverse Event Velocity
                </h2>
                <p className="text-[11px] text-slate-400">Monthly volume vs serious cases</p>
              </div>
              <div className="flex items-center gap-3">
                <div className="hidden sm:flex items-center gap-3 text-[10.5px] font-mono">
                  <span className="flex items-center gap-1.5 text-slate-300">
                    <span className="w-2 h-0.5 rounded-full bg-teal-400" />
                    Total
                  </span>
                  <span className="flex items-center gap-1.5 text-slate-300">
                    <span className="w-2 h-0.5 rounded-full bg-rose-400" />
                    Serious
                  </span>
                </div>
                <div className="flex items-center p-0.5 rounded-lg bg-[#060A0F] border border-slate-500/20">
                  {(["area", "bar"] as const).map((mode) => (
                    <button
                      key={mode}
                      onClick={() => setChartMode(mode)}
                      className={`relative px-2 py-0.5 rounded-md text-[10px] font-mono uppercase tracking-wider transition-colors ${
                        chartMode === mode ? "text-teal-200" : "text-slate-500 hover:text-slate-300"
                      }`}
                    >
                      {chartMode === mode && (
                        <motion.span
                          layoutId="chart-mode-pill"
                          transition={SPRING_SNAPPY}
                          className="absolute inset-0 rounded-md bg-teal-500/20 border border-teal-400/30"
                        />
                      )}
                      <span className="relative z-10">{mode}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="h-[224px] w-full">
              {data && (
                <ResponsiveContainer width="100%" height="100%">
                  {chartMode === "area" ? (
                    <AreaChart data={data.trends} margin={{ top: 8, right: 24, left: -16, bottom: 2 }}>
                      <defs>
                        <linearGradient id="heroTealFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#2DD4BF" stopOpacity={0.3} />
                          <stop offset="100%" stopColor="#2DD4BF" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="heroCoralFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#F43F5E" stopOpacity={0.2} />
                          <stop offset="100%" stopColor="#F43F5E" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" vertical={false} />
                      <XAxis
                        dataKey="month"
                        padding={{ left: 6, right: 10 }}
                        tick={{ fontSize: 10.5, fill: "#94A3B8", fontFamily: "var(--font-mono)" }}
                        axisLine={{ stroke: "rgba(148,163,184,0.12)" }}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fontSize: 10.5, fill: "#64748B", fontFamily: "var(--font-mono)" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip contentStyle={DARK_TOOLTIP_STYLE} />
                      <Area
                        type="monotone"
                        dataKey="total"
                        name="Total Cases"
                        stroke="#2DD4BF"
                        strokeWidth={2.25}
                        fill="url(#heroTealFill)"
                        isAnimationActive={!prefersReduced}
                        animationDuration={640}
                      />
                      <Area
                        type="monotone"
                        dataKey="serious"
                        name="Serious Cases"
                        stroke="#FB7185"
                        strokeWidth={1.75}
                        fill="url(#heroCoralFill)"
                        isAnimationActive={!prefersReduced}
                        animationDuration={740}
                      />
                    </AreaChart>
                  ) : (
                    <BarChart data={data.trends} margin={{ top: 8, right: 16, left: -16, bottom: 2 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" vertical={false} />
                      <XAxis
                        dataKey="month"
                        tick={{ fontSize: 10.5, fill: "#94A3B8", fontFamily: "var(--font-mono)" }}
                        axisLine={{ stroke: "rgba(148,163,184,0.12)" }}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fontSize: 10.5, fill: "#64748B", fontFamily: "var(--font-mono)" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip contentStyle={DARK_TOOLTIP_STYLE} />
                      <Bar dataKey="total" name="Total Cases" fill="#2DD4BF" radius={[4, 4, 0, 0]} maxBarSize={30} />
                      <Bar dataKey="serious" name="Serious Cases" fill="#F43F5E" radius={[4, 4, 0, 0]} maxBarSize={30} />
                    </BarChart>
                  )}
                </ResponsiveContainer>
              )}
            </div>
          </StaggerItem>
        </div>

        {/* Right (5 cols): Elevated Operational Triage Queue */}
        <StaggerItem className="lg:col-span-5 vs-panel rounded-2xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3.5">
            <div>
              <h2 className="text-[15px] font-semibold text-slate-100 tracking-tight">Operational Triage Queue</h2>
              <p className="text-[11px] text-slate-400">Priority serious & follow-up cases requiring analyst action</p>
            </div>
            <Link
              href="/cases"
              className="group text-[11px] font-mono text-teal-300 hover:text-teal-200 flex items-center gap-0.5 transition-colors"
            >
              All <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>

          <div className="space-y-2 flex-1">
            {data?.attentionQueue.slice(0, 6).map((c, idx) => {
              const isSerious = c.seriousness === "SERIOUS";
              return (
                <motion.div
                  key={c.id}
                  initial={prefersReduced ? false : { opacity: 0, x: 6 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.24, delay: Math.min(idx * 0.04, 0.24), ease: EASE_OUT_EXPO }}
                >
                  <Link
                    href={`/cases/${c.id}`}
                    className="group relative flex items-center justify-between gap-2.5 p-2.5 rounded-xl bg-[#080E17]/80 hover:bg-[#192231] border border-slate-500/14 hover:border-teal-400/30 transition-all overflow-hidden"
                  >
                    <span
                      className={`absolute left-0 top-2 bottom-2 w-[2.5px] rounded-r-full ${
                        isSerious ? "bg-rose-400" : "bg-amber-400"
                      }`}
                    />
                    <div className="pl-2 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11.5px] font-semibold text-teal-300">{c.caseNumber}</span>
                        <SeriousnessBadge level={c.seriousness} />
                      </div>
                      <div className="text-xs text-slate-300 truncate mt-1">
                        {c.suspectedMedication} <span className="text-slate-600">·</span>{" "}
                        <span className="text-slate-400">{c.reportedReaction}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <StatusBadge status={c.status} />
                      <ChevronRight className="w-3.5 h-3.5 text-slate-600 group-hover:text-teal-300 group-hover:translate-x-0.5 transition-all" />
                    </div>
                  </Link>
                </motion.div>
              );
            })}
            {data?.attentionQueue.length === 0 && (
              <div className="text-xs text-slate-500 py-12 text-center">No urgent cases match current filters.</div>
            )}
          </div>
        </StaggerItem>
      </StaggerContainer>

      {/* Lower Asymmetric Analytical Band (5 / 4 / 3) */}
      <StaggerContainer className="grid grid-cols-1 lg:grid-cols-12 gap-4" stagger={0.07} delay={0.12}>
        <StaggerItem className="lg:col-span-5 vs-panel rounded-2xl p-5">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-[14px] font-semibold text-slate-100">Medication Signal Frequency</h2>
            <Link href="/analytics" className="text-[10.5px] font-mono text-teal-300 hover:underline">
              Matrix →
            </Link>
          </div>
          <p className="text-[11px] text-slate-500 mb-3">Report volume only — not established causation</p>
          <div className="h-[208px] w-full">
            {data && (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.medicationFrequency} layout="vertical" margin={{ top: 0, right: 16, left: 4, bottom: 0 }}>
                  <defs>
                    <linearGradient id="medBarGrad" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#0D9488" />
                      <stop offset="100%" stopColor="#2DD4BF" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 10.5, fill: "#64748B", fontFamily: "var(--font-mono)" }} axisLine={false} tickLine={false} />
                  <YAxis dataKey="medication" type="category" width={92} tick={{ fontSize: 11, fill: "#CBD5E1" }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={DARK_TOOLTIP_STYLE} cursor={{ fill: "rgba(45,212,191,0.06)" }} />
                  <Bar
                    dataKey="count"
                    name="Reports"
                    fill="url(#medBarGrad)"
                    radius={[0, 5, 5, 0]}
                    barSize={13}
                    isAnimationActive={!prefersReduced}
                    animationDuration={640}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </StaggerItem>

        <StaggerItem className="lg:col-span-4 vs-panel rounded-2xl p-5 flex flex-col">
          <h2 className="text-[14px] font-semibold text-slate-100">Intake Channel Mix</h2>
          <p className="text-[11px] text-slate-500 mb-3">Distribution across reporting sources</p>
          <div className="flex-1 flex items-center gap-3 min-h-[196px]">
            <div className="w-[148px] h-[168px] shrink-0">
              {data && (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.sourceDistribution}
                      dataKey="count"
                      nameKey="source"
                      innerRadius={45}
                      outerRadius={66}
                      paddingAngle={3}
                      stroke="none"
                      isAnimationActive={!prefersReduced}
                      animationDuration={680}
                    >
                      {data.sourceDistribution.map((entry, idx) => (
                        <Cell key={entry.source} fill={DONUT_COLORS[idx % DONUT_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={DARK_TOOLTIP_STYLE}
                      formatter={(val, name) => [val, SOURCE_LABELS[String(name)] ?? String(name)]}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
            <div className="flex-1 space-y-2 min-w-0">
              {data?.sourceDistribution.map((s, idx) => {
                const pct = total > 0 ? Math.round((s.count / total) * 100) : 0;
                return (
                  <div key={s.source} className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="flex items-center gap-2 min-w-0 text-slate-300 truncate">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length] }}
                      />
                      <span className="truncate">{SOURCE_LABELS[s.source] ?? s.source}</span>
                    </span>
                    <span className="font-mono text-slate-400 shrink-0 tabular-nums">
                      {s.count} <span className="text-slate-600">({pct}%)</span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </StaggerItem>

        <StaggerItem className="lg:col-span-3 vs-panel rounded-2xl p-5">
          <h2 className="text-[14px] font-semibold text-slate-100">Audit Stream</h2>
          <p className="text-[11px] text-slate-500 mb-3.5">Latest workflow events</p>
          <div className="relative space-y-3 pl-4">
            <span className="absolute left-[5px] top-1.5 bottom-1.5 w-px bg-slate-700/70" />
            {data?.recentActivity.slice(0, 5).map((a, idx) => (
              <motion.div
                key={a.id}
                initial={prefersReduced ? false : { opacity: 0, x: -4 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.22, delay: idx * 0.04, ease: EASE_OUT_EXPO }}
                className="relative text-xs"
              >
                <span className="absolute -left-[15px] top-1.5 w-2 h-2 rounded-full bg-teal-400 ring-4 ring-[#141B26]" />
                <div className="flex items-center justify-between gap-2">
                  <Link href={`/cases/${a.caseId}`} className="font-mono text-[11px] font-medium text-teal-300 hover:underline">
                    {a.caseNumber}
                  </Link>
                  <span className="text-[9.5px] font-mono text-slate-500">{formatDateTime(a.createdAt)}</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-snug mt-0.5 line-clamp-1">{a.details}</p>
              </motion.div>
            ))}
          </div>
        </StaggerItem>
      </StaggerContainer>
    </div>
  );
}
