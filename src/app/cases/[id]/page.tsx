"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  GitCompareArrows,
  Save,
} from "lucide-react";
import { SeriousnessBadge, StatusBadge } from "@/components/StatusBadge";
import {
  EASE_OUT_EXPO,
  SPRING_SNAPPY,
  SuccessBurst,
  TactileButton,
} from "@/components/MotionPrimitives";
import { CASE_STATUSES, STATUS_LABELS, type SafetyCaseDTO } from "@/lib/types";
import { formatDate, formatDateTime } from "@/lib/utils";
import { useToast } from "@/components/Toast";

interface AuditEventDTO {
  id: string;
  action: string;
  actor: string;
  details: string;
  createdAt: string;
}

interface RelatedDuplicate {
  id: string;
  score: number;
  status: string;
  reasons: string[];
  otherCase: SafetyCaseDTO;
}

export default function CaseDetailPage() {
  const params = useParams();
  const id = String(params.id);
  const { toast } = useToast();
  const prefersReduced = useReducedMotion();

  const [safetyCase, setSafetyCase] = useState<SafetyCaseDTO | null>(null);
  const [auditEvents, setAuditEvents] = useState<AuditEventDTO[]>([]);
  const [duplicates, setDuplicates] = useState<RelatedDuplicate[]>([]);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [approveBurst, setApproveBurst] = useState(false);

  async function load() {
    const res = await fetch(`/api/cases/${id}`);
    if (!res.ok) return;
    const data = await res.json();
    setSafetyCase(data.case);
    setAuditEvents(data.auditEvents ?? []);
    setDuplicates(data.duplicates ?? []);
    setNotes(data.case.reviewerNotes ?? "");
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function updateCase(patch: Record<string, unknown>, message: string, burst = false) {
    setSaving(true);
    try {
      const res = await fetch(`/api/cases/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error("Update failed");
      if (burst) {
        setApproveBurst(true);
        setTimeout(() => setApproveBurst(false), 650);
      }
      toast(message, "success");
      await load();
    } catch {
      toast("Failed to update case.", "error");
    } finally {
      setSaving(false);
    }
  }

  if (!safetyCase) {
    return <div className="p-8 text-xs font-mono text-slate-500">Loading safety case dossier...</div>;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1.5">
          <Link href="/cases" className="group inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-teal-300 transition-colors">
            <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5" /> Back to Case Repository
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold font-mono text-slate-50 tracking-tight">{safetyCase.caseNumber}</h1>
            <StatusBadge status={safetyCase.status} />
            <SeriousnessBadge level={safetyCase.seriousness} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <TactileButton
            subtle
            disabled={saving}
            onClick={() => updateCase({ status: "FOLLOW_UP_REQUIRED" }, "Marked as Follow-up Required.")}
            className="px-3.5 py-2 rounded-lg border border-rose-400/30 bg-rose-500/12 hover:bg-rose-500/20 text-rose-200 text-xs font-medium transition-colors"
          >
            Request Follow-up
          </TactileButton>
          <div className="relative">
            <TactileButton
              windUp
              disabled={saving}
              onClick={() => updateCase({ status: "APPROVED" }, `Case ${safetyCase.caseNumber} approved.`, true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-400 hover:to-cyan-400 text-[#041216] text-xs font-semibold shadow-[0_0_22px_-6px_rgba(20,184,166,0.6)] transition-all"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Approve Case
            </TactileButton>
            <SuccessBurst active={approveBurst} />
          </div>
        </div>
      </div>

      {/* Horizontal Lifecycle Pipeline Stepper */}
      <div className="vs-panel rounded-xl p-2 flex flex-wrap items-center gap-1.5">
        {CASE_STATUSES.map((s) => {
          const active = safetyCase.status === s;
          return (
            <button
              key={s}
              onClick={() =>
                updateCase(
                  { status: s },
                  `Lifecycle status moved to ${STATUS_LABELS[s]}.`,
                  s === "APPROVED"
                )
              }
              className={`relative px-3.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                active ? "text-teal-200" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="lifecycle-active-step"
                  transition={SPRING_SNAPPY}
                  className="absolute inset-0 rounded-lg bg-teal-500/18 border border-teal-400/40 shadow-[0_0_16px_-4px_rgba(20,184,166,0.4)]"
                />
              )}
              {!active && (
                <span className="absolute inset-0 rounded-lg bg-[#080E17]/60 border border-slate-500/12 hover:border-slate-500/25 transition-colors" />
              )}
              <span className="relative z-10">{STATUS_LABELS[s]}</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Dossier */}
        <div className="lg:col-span-7 space-y-4">
          {safetyCase.missingFields.length > 0 && (
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-500/10 border border-amber-400/30 text-xs text-amber-200"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
              <div>
                <strong>Missing fields:</strong>{" "}
                <span className="font-mono text-[11px]">{safetyCase.missingFields.join(", ")}</span>
              </div>
            </motion.div>
          )}

          <div className="vs-panel rounded-2xl p-5">
            <h2 className="text-sm font-semibold text-slate-100 mb-4">Structured Case Dossier</h2>
            <dl className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              {[
                { label: "Suspected Medication", value: safetyCase.suspectedMedication, mono: false },
                { label: "Normalized INN", value: safetyCase.normalizedMedication, mono: true },
                { label: "Reported Reaction", value: safetyCase.reportedReaction, mono: false },
                { label: "Patient Age", value: safetyCase.patientAge ?? "Not reported", mono: true },
                { label: "Patient Gender", value: safetyCase.patientGender ?? "Not reported", mono: false },
                { label: "Event Date", value: formatDate(safetyCase.eventDate), mono: true },
                { label: "Reporter", value: safetyCase.reporterName ?? "Not reported", mono: false },
                { label: "Country", value: safetyCase.country ?? "Not reported", mono: false },
                { label: "Extraction Mode", value: safetyCase.extractionMode.replace(/_/g, " "), mono: true },
              ].map((item) => (
                <div key={item.label} className="p-3 rounded-xl bg-[#080E17]/75 border border-slate-500/12">
                  <dt className="text-slate-500 text-[10px] font-mono uppercase tracking-wider">{item.label}</dt>
                  <dd className={`font-medium text-slate-100 mt-1 ${item.mono ? "font-mono text-[11.5px] text-teal-200" : ""}`}>
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="vs-panel rounded-2xl p-5 space-y-2.5">
            <h2 className="text-sm font-semibold text-slate-100">Verbatim Safety Narrative</h2>
            <p className="text-xs text-slate-300 leading-relaxed bg-[#080E17]/80 p-4 rounded-xl border border-slate-500/14 border-l-2 border-l-teal-400/60">
              {safetyCase.rawNarrative}
            </p>
          </div>

          <div className="vs-panel rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-100">Analyst Review Notes</h2>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Document clinical review rationale or follow-up request..."
              className="vs-input w-full text-xs p-3 rounded-xl"
            />
            <TactileButton
              subtle
              disabled={saving}
              onClick={() => updateCase({ reviewerNotes: notes }, "Reviewer notes saved.")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#121D2D] hover:bg-[#17263B] border border-teal-400/35 text-teal-200 text-xs font-medium"
            >
              <Save className="w-3.5 h-3.5" /> Save Notes
            </TactileButton>
          </div>
        </div>

        {/* Right: Duplicates + Connected Audit Timeline */}
        <div className="lg:col-span-5 space-y-4">
          {duplicates.length > 0 && (
            <div className="vs-panel rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                  <GitCompareArrows className="w-4 h-4 text-teal-300" />
                  Linked Duplicates ({duplicates.length})
                </h2>
                <Link href="/duplicates" className="text-[11px] font-mono text-teal-300 hover:underline">
                  Compare →
                </Link>
              </div>
              {duplicates.map((d) => (
                <div key={d.id} className="p-3 rounded-xl border border-teal-400/25 bg-teal-500/[0.06] text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <Link href={`/cases/${d.otherCase.id}`} className="font-mono font-semibold text-teal-300 hover:underline">
                      {d.otherCase.caseNumber}
                    </Link>
                    <span className="font-mono font-semibold text-teal-200">{d.score.toFixed(1)}% match</span>
                  </div>
                  <p className="text-[11px] text-slate-400">{d.reasons.join(" · ")}</p>
                </div>
              ))}
            </div>
          )}

          <div className="vs-panel rounded-2xl p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              <Clock className="w-4 h-4 text-slate-400" />
              Timestamped Audit Trail
            </h2>
            <div className="relative space-y-4 pl-5">
              <span className="absolute left-[6px] top-1.5 bottom-1.5 w-px bg-slate-700/70" />
              {auditEvents.map((e, idx) => (
                <motion.div
                  key={e.id}
                  initial={prefersReduced ? false : { opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.24, delay: Math.min(idx * 0.04, 0.28), ease: EASE_OUT_EXPO }}
                  className="relative text-xs"
                >
                  <span className="absolute -left-[18px] top-1 w-2.5 h-2.5 rounded-full bg-teal-400 ring-4 ring-[#0D1522]" />
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold text-slate-200">
                      {e.action.replace(/_/g, " ")}
                    </span>
                    <span className="text-[10px] font-mono text-slate-500">{formatDateTime(e.createdAt)}</span>
                  </div>
                  <p className="text-slate-400 mt-0.5 leading-relaxed">{e.details}</p>
                  <p className="text-[10px] font-mono text-slate-500 mt-0.5">Actor: {e.actor}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
