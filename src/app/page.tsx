"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  FilePlus2,
  GitCompareArrows,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  AnimatedNumber,
  MagneticButton,
  SimilarityArcGauge,
  SpotlightCard,
} from "@/components/MotionPrimitives";

const HeroScene3D = dynamic(() => import("@/components/HeroScene3D"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center">
      <div className="w-72 h-72 rounded-full border border-teal-400/20 bg-teal-500/[0.05] animate-pulse" />
    </div>
  ),
});

interface LiveMetrics {
  total: number;
  pendingReview: number;
  seriousCount: number;
  suspectedDuplicates: number;
  approvedCount: number;
}

const INTAKE_PREVIEWS = {
  complete: {
    label: "Complete Serious Case",
    narrative:
      "“58-year-old male initiated Lipitor 40 mg daily. On 2026-12-10 developed severe muscle pain and elevated liver enzymes requiring hospitalization. Reported by Dr. Elena Patel.”",
    fields: [
      { k: "Medication", v: "Lipitor → atorvastatin", tone: "text-teal-300" },
      { k: "Reaction", v: "Elevated liver enzymes", tone: "text-slate-100" },
      { k: "Seriousness", v: "SERIOUS · Hospitalization", tone: "text-rose-300" },
      { k: "Duplicate Check", v: "94.7% Match · VS-2026-0001", tone: "text-teal-200" },
    ],
  },
  incomplete: {
    label: "Incomplete Patient Report",
    narrative:
      "“Patient self-reported persistent vomiting after increasing Ozempic dose. Unsure of exact event date. No hospitalization occurred.”",
    fields: [
      { k: "Medication", v: "Ozempic → semaglutide", tone: "text-teal-300" },
      { k: "Reaction", v: "Persistent vomiting", tone: "text-slate-100" },
      { k: "Seriousness", v: "NON-SERIOUS (negation-aware)", tone: "text-emerald-300" },
      { k: "Missing Fields", v: "age, gender, eventDate flagged", tone: "text-amber-300" },
    ],
  },
} as const;

export default function LandingPage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const envSectionRef = useRef<HTMLElement>(null);
  const [metrics, setMetrics] = useState<LiveMetrics | null>(null);
  const [previewKey, setPreviewKey] = useState<"complete" | "incomplete">("complete");

  useEffect(() => {
    fetch("/api/dashboard")
      .then((r) => r.json())
      .then((d) => {
        if (d?.metrics) setMetrics(d.metrics);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced || !containerRef.current) return;

    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      gsap.from(".hero-reveal", {
        y: 26,
        opacity: 0,
        duration: 0.85,
        stagger: 0.09,
        ease: "power3.out",
        clearProps: "transform",
      });

      gsap.to(".hero-float-panel", {
        y: -52,
        ease: "none",
        scrollTrigger: {
          trigger: ".hero-section",
          start: "top top",
          end: "bottom top",
          scrub: 0.6,
        },
      });

      gsap.utils.toArray<HTMLElement>(".showcase-reveal").forEach((el) => {
        gsap.from(el, {
          y: 34,
          opacity: 0,
          duration: 0.78,
          ease: "power3.out",
          scrollTrigger: {
            trigger: el,
            start: "top 82%",
            toggleActions: "play none none reverse",
          },
        });
      });

      if (envSectionRef.current) {
        gsap.to(envSectionRef.current, {
          backgroundColor: "#F1F5F9",
          color: "#0F172A",
          ease: "none",
          scrollTrigger: {
            trigger: envSectionRef.current,
            start: "top 72%",
            end: "top 28%",
            scrub: true,
          },
        });
      }
    }, containerRef);

    return () => ctx.revert();
  }, []);

  const seriousRate =
    metrics && metrics.total > 0 ? Math.round((metrics.seriousCount / metrics.total) * 100) : 0;
  const approvedRate =
    metrics && metrics.total > 0 ? Math.round((metrics.approvedCount / metrics.total) * 100) : 0;
  const activePreview = INTAKE_PREVIEWS[previewKey];

  return (
    <div ref={containerRef} className="-mx-4 lg:-mx-6 -my-5 lg:-my-6">
      {/* ─── FULL-VIEWPORT THREE.JS HERO ─── */}
      <section className="hero-section relative min-h-[calc(100vh-64px)] flex items-center justify-center overflow-hidden bg-[#060A0F] px-6 py-16">
        <div className="absolute inset-0 z-0 opacity-95">
          <HeroScene3D />
        </div>

        <div className="pointer-events-none absolute inset-0 z-[1] bg-[radial-gradient(circle_at_center,rgba(6,10,15,0.18)_0%,rgba(6,10,15,0.74)_76%,#060A0F_100%)]" />

        {/* Floating Live-Data Telemetry Cards */}
        <div className="hero-float-panel hidden xl:block absolute left-8 top-24 z-10 w-60 rounded-2xl bg-[#141B26]/72 backdrop-blur-xl border border-teal-400/25 p-5 shadow-[0_24px_48px_-16px_rgba(0,0,0,0.85)]">
          <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.14em] text-teal-300">
            <span>Live Safety Cases</span>
            <span className="w-1.5 h-1.5 rounded-full bg-teal-400 vs-live-dot" />
          </div>
          <div className="text-3xl font-mono font-semibold text-slate-50 mt-2">
            {metrics ? <AnimatedNumber value={metrics.total} duration={0.7} /> : "—"}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {metrics ? `${metrics.pendingReview} awaiting human review` : "Synced with local database"}
          </div>
        </div>

        <div className="hero-float-panel hidden xl:block absolute right-8 bottom-24 z-10 w-60 rounded-2xl bg-[#141B26]/72 backdrop-blur-xl border border-slate-500/25 p-5 shadow-[0_24px_48px_-16px_rgba(0,0,0,0.85)]">
          <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.14em] text-rose-300">
            <span>Open Duplicates</span>
            <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
          </div>
          <div className="text-3xl font-mono font-semibold text-slate-50 mt-2">
            {metrics ? <AnimatedNumber value={metrics.suspectedDuplicates} duration={0.7} /> : "—"}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {metrics ? `${seriousRate}% potentially serious share` : "Weighted similarity flagged"}
          </div>
        </div>

        {/* Center Editorial Hero Content */}
        <div className="relative z-10 max-w-4xl mx-auto text-center space-y-6">
          <div className="hero-reveal inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#141B26]/80 backdrop-blur-md border border-teal-400/30 text-[11px] font-mono uppercase tracking-[0.16em] text-teal-300">
            <span className="w-1.5 h-1.5 rounded-full bg-teal-400 vs-live-dot" />
            VigiSense AI · Pharmacovigilance Intelligence
          </div>

          <h1 className="hero-reveal vs-display-heading text-slate-50">
            Intelligence for
            <br />
            <span className="bg-gradient-to-r from-teal-300 via-cyan-200 to-teal-400 bg-clip-text text-transparent">
              Safer Medicines.
            </span>
          </h1>

          <p className="hero-reveal text-base sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
            AI-assisted adverse event intake, explainable duplicate detection, and auditable drug safety operations — grounded in verbatim evidence and human judgment.
          </p>

          <div className="hero-reveal flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link href="/dashboard">
              <MagneticButton className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2DD4BF] hover:bg-[#5EEAD4] text-[#041216] text-sm font-semibold shadow-[0_0_32px_-6px_rgba(45,212,191,0.7)] transition-colors">
                Launch Command Centre
                <ArrowRight className="w-4 h-4" />
              </MagneticButton>
            </Link>
            <a
              href="#capabilities"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#141B26]/85 hover:bg-[#1B2534] border border-slate-500/30 hover:border-teal-400/40 text-slate-100 text-sm font-medium backdrop-blur-md transition-colors"
            >
              Explore AI Capabilities
              <ArrowDown className="w-4 h-4 text-teal-300" />
            </a>
          </div>
        </div>
      </section>

      {/* ─── 01 · INTERACTIVE AI EXTRACTION PREVIEW ─── */}
      <section id="capabilities" className="bg-[#060A0F] border-t border-slate-500/12 px-6 py-24 scroll-mt-16">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-5 space-y-6 showcase-reveal">
            <span className="text-[11px] font-mono uppercase tracking-[0.16em] text-teal-300">
              01 · AI Safety Intake
            </span>
            <h2 className="vs-section-heading text-slate-50">
              Zero hallucinations.
              <br />
              Every field cited.
            </h2>
            <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
              Convert raw physician or patient narratives into validated structured records using Gemini AI (or deterministic Demo Mode). Missing facts are flagged instead of guessed.
            </p>
            <Link
              href="/intake"
              className="inline-flex items-center gap-2 text-sm font-medium text-teal-300 hover:text-teal-200"
            >
              Open Split-Screen Intake <FilePlus2 className="w-4 h-4" />
            </Link>
          </div>

          <div className="lg:col-span-7 showcase-reveal">
            <SpotlightCard className="rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-500/15 pb-3">
                <span className="text-[11px] font-mono text-slate-400">INTERACTIVE EXTRACTION TRACE</span>
                <div className="flex gap-1.5">
                  {(["complete", "incomplete"] as const).map((key) => (
                    <button
                      key={key}
                      onClick={() => setPreviewKey(key)}
                      className={`text-[10.5px] font-mono px-2.5 py-1 rounded-md border transition-colors ${
                        previewKey === key
                          ? "bg-teal-500/18 border-teal-400/40 text-teal-200"
                          : "bg-[#060A0F] border-slate-500/20 text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      {INTAKE_PREVIEWS[key].label}
                    </button>
                  ))}
                </div>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed bg-[#060A0F]/80 p-4 rounded-xl border border-slate-500/15 border-l-2 border-l-teal-400/70">
                {activePreview.narrative}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {activePreview.fields.map((row) => (
                  <div key={row.k} className="p-3.5 rounded-xl bg-[#060A0F]/80 border border-slate-500/15">
                    <div className="font-mono text-[10px] text-slate-500 uppercase tracking-wider">{row.k}</div>
                    <div className={`font-medium mt-1 ${row.tone}`}>{row.v}</div>
                  </div>
                ))}
              </div>
            </SpotlightCard>
          </div>
        </div>
      </section>

      {/* ─── 02 · DUPLICATE DETECTION CHAPTER ─── */}
      <section className="bg-[#0B1018] border-t border-slate-500/12 px-6 py-24">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 order-2 lg:order-1 showcase-reveal">
            <SpotlightCard className="rounded-2xl p-8 flex flex-col sm:flex-row items-center gap-8">
              <SimilarityArcGauge score={91.8} size={116} strokeWidth={8} />
              <div className="space-y-3 text-center sm:text-left">
                <div className="text-xs font-mono uppercase tracking-[0.14em] text-teal-300">
                  Weighted Resolution Engine
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Normalizes brand/generic INN terms (35%), reaction synonyms (30%), event dates (15%), demographics (12%), and narrative overlap (8%).
                </p>
                <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
                  <span className="text-[11px] font-mono px-2.5 py-1 rounded bg-teal-500/12 border border-teal-400/25 text-teal-200">
                    {metrics ? `${metrics.suspectedDuplicates} Live Open Pairs` : "Live Pairs"}
                  </span>
                  <span className="text-[11px] font-mono px-2.5 py-1 rounded bg-amber-500/12 border border-amber-400/25 text-amber-200">
                    Zero Auto-Delete
                  </span>
                </div>
              </div>
            </SpotlightCard>
          </div>

          <div className="lg:col-span-6 order-1 lg:order-2 space-y-6 showcase-reveal">
            <span className="text-[11px] font-mono uppercase tracking-[0.16em] text-cyan-300">
              02 · Duplicate Detection
            </span>
            <h2 className="vs-section-heading text-slate-50">
              Surface duplicates
              <br />
              without erasing history.
            </h2>
            <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
              Side-by-side comparison highlights exact matching attributes and explainable score reasons so analysts stay in full command of follow-up versus duplicate classification.
            </p>
            <Link
              href="/duplicates"
              className="inline-flex items-center gap-2 text-sm font-medium text-teal-300 hover:text-teal-200"
            >
              Open Duplicate Arena <GitCompareArrows className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ─── 03 · CINEMATIC DARK-TO-LIGHT ANALYTICS & GOVERNANCE TRANSITION ─── */}
      <section
        ref={envSectionRef}
        className="transition-colors px-6 py-28"
        style={{ backgroundColor: "#060A0F", color: "#F1F5F9" }}
      >
        <div className="max-w-6xl mx-auto space-y-12 showcase-reveal">
          <div className="max-w-3xl space-y-4">
            <span className="text-[11px] font-mono uppercase tracking-[0.16em] text-teal-600 font-semibold">
              03 · Safety Analytics & Governance
            </span>
            <h2 className="vs-section-heading">
              From noisy intake streams
              <br />
              to auditable safety clarity.
            </h2>
            <p className="text-base opacity-80 leading-relaxed">
              Live co-occurrence matrices, source reporting patterns, and timestamped audit trails computed directly from stored synthetic records.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {[
              {
                label: "Stored Safety Reports",
                value: metrics ? metrics.total : 108,
                suffix: "",
                note: "Synthetic seeded database",
                icon: BarChart3,
              },
              {
                label: "Approved Clearance Rate",
                value: approvedRate,
                suffix: "%",
                note: "Completed lifecycle reviews",
                icon: CheckCircle2,
              },
              {
                label: "Human-in-the-Loop",
                value: 100,
                suffix: "%",
                note: "Never auto-merged or deleted",
                icon: ShieldCheck,
              },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="rounded-2xl p-6 bg-white/80 backdrop-blur-md border border-slate-300/70 text-slate-900 shadow-[0_18px_40px_-24px_rgba(15,23,42,0.25)]"
                >
                  <Icon className="w-5 h-5 text-teal-600 mb-4" />
                  <div className="text-4xl font-mono font-bold tracking-tight">
                    <AnimatedNumber value={stat.value} suffix={stat.suffix} duration={0.75} />
                  </div>
                  <div className="text-sm font-semibold mt-2">{stat.label}</div>
                  <div className="text-xs text-slate-600 mt-1">{stat.note}</div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ─── 04 · AI COPILOT FINALE ─── */}
      <section className="bg-[#060A0F] border-t border-slate-500/15 px-6 py-28">
        <div className="max-w-4xl mx-auto text-center space-y-6 showcase-reveal">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-teal-500/10 border border-teal-400/25 text-[11px] font-mono text-teal-300 uppercase tracking-[0.14em]">
            <Sparkles className="w-3.5 h-3.5" />
            04 · Grounded AI Safety Copilot
          </div>
          <h2 className="vs-section-heading text-slate-50">
            Step into the live platform.
          </h2>
          <p className="text-sm sm:text-base text-slate-400 max-w-xl mx-auto leading-relaxed">
            Launch the operational Command Centre, run a two-minute guided intake demo, or interrogate real case records with the AI Copilot.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
            <Link href="/dashboard">
              <MagneticButton className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2DD4BF] hover:bg-[#5EEAD4] text-[#041216] text-sm font-semibold shadow-[0_0_32px_-6px_rgba(45,212,191,0.7)]">
                Launch Command Centre
                <ArrowRight className="w-4 h-4" />
              </MagneticButton>
            </Link>
            <Link href="/intake">
              <MagneticButton className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#141B26] hover:bg-[#1B2534] border border-slate-500/25 text-slate-100 text-sm font-medium">
                Try AI Case Intake
              </MagneticButton>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
