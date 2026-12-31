"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  GitCompareArrows,
  Loader2,
  Save,
  Sparkles,
  Upload,
} from "lucide-react";
import { SAMPLE_REPORTS } from "@/lib/sample-reports";
import type { ExtractedCase } from "@/lib/types";
import { useToast } from "@/components/Toast";
import {
  AnimatedNumber,
  EASE_OUT_EXPO,
  ExtractionScanOverlay,
  MiniRadialRing,
  SPRING_SNAPPY,
  SPRING_TACTILE,
  SuccessBurst,
  TactileButton,
} from "@/components/MotionPrimitives";

interface DuplicatePreviewItem {
  caseId: string;
  caseNumber: string;
  suspectedMedication: string;
  reportedReaction: string;
  eventDate: string | null;
  patientAge: number | null;
  patientGender: string | null;
  score: number;
  reasons: string[];
}

export default function IntakePage() {
  const router = useRouter();
  const { toast } = useToast();
  const prefersReduced = useReducedMotion();

  const [selectedSampleId, setSelectedSampleId] = useState(SAMPLE_REPORTS[0].id);
  const [source, setSource] = useState("PHYSICIAN");
  const [narrative, setNarrative] = useState(SAMPLE_REPORTS[0].narrative);
  const [extracting, setExtracting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [extractionMode, setExtractionMode] = useState<string | null>(null);
  const [extracted, setExtracted] = useState<ExtractedCase | null>(null);
  const [duplicatePreview, setDuplicatePreview] = useState<DuplicatePreviewItem[]>([]);
  const [extractBurst, setExtractBurst] = useState(false);
  const [saveBurst, setSaveBurst] = useState(false);

  const pipelineStep = extracted ? 3 : extracting ? 2 : 1;

  async function handleExtract() {
    if (narrative.trim().length < 10) {
      toast("Please enter a safety report narrative (at least 10 characters).", "error");
      return;
    }
    setExtracting(true);
    try {
      const res = await fetch("/api/intake/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ narrative }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Extraction failed");
      setExtracted(data.extracted);
      setExtractionMode(data.mode);
      setDuplicatePreview(data.duplicatePreview ?? []);
      setExtractBurst(true);
      setTimeout(() => setExtractBurst(false), 650);
      toast(
        data.mode === "GEMINI_AI"
          ? "Structured fields extracted with Gemini AI."
          : "Extracted in Deterministic Demo Mode (no API key configured).",
        "info"
      );
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to extract report.", "error");
    } finally {
      setExtracting(false);
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast("File size must be under 2 MB.", "error");
      return;
    }
    const text = await file.text();
    if (file.name.endsWith(".csv")) {
      setSource("CSV_IMPORT");
      const lines = text.split(/\r?\n/).filter(Boolean);
      setNarrative(lines.slice(0, 5).join("\n"));
    } else if (file.name.endsWith(".pdf")) {
      setSource("PDF_UPLOAD");
      setNarrative(
        text.replace(/[^\x20-\x7E\n]/g, " ").replace(/\s+/g, " ").slice(0, 2000) ||
          SAMPLE_REPORTS[1].narrative
      );
    } else {
      setNarrative(text.slice(0, 4000));
    }
    setSelectedSampleId("");
    toast(`Loaded ${file.name} for intake review.`, "success");
  }

  async function handleSaveCase() {
    if (!extracted) return;
    setSaving(true);
    try {
      const res = await fetch("/api/cases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source,
          status: extracted.missingFields.length > 0 ? "FOLLOW_UP_REQUIRED" : "UNDER_REVIEW",
          rawNarrative: narrative,
          patientAge: extracted.patientAge,
          patientGender: extracted.patientGender,
          suspectedMedication: extracted.suspectedMedication,
          reportedReaction: extracted.reportedReaction,
          secondaryReactions: extracted.secondaryReactions,
          eventDate: extracted.eventDate,
          reporterName: extracted.reporterName,
          reporterType: extracted.reporterType,
          reporterContact: extracted.reporterContact,
          country: extracted.country,
          seriousness: extracted.seriousness,
          seriousnessCriteria: extracted.seriousnessCriteria,
          extractionMode: extractionMode ?? "MANUAL",
          extractionConfidence: extracted.confidence,
          missingFields: extracted.missingFields,
          sourceReferences: extracted.sourceReferences,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to save case");
      setSaveBurst(true);
      toast(
        data.duplicateMatches?.length > 0
          ? `Saved ${data.case.caseNumber}. Flagged ${data.duplicateMatches.length} potential duplicate(s)!`
          : `Saved ${data.case.caseNumber} to Case Management.`,
        "success"
      );
      setTimeout(() => {
        if (data.duplicateMatches?.length > 0) {
          router.push("/duplicates");
        } else {
          router.push(`/cases/${data.case.id}`);
        }
      }, 260);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to save case.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header + 3-Step Pipeline Indicator */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[10.5px] font-mono uppercase tracking-[0.16em] text-teal-400/90 mb-1">
            <span className="w-1.5 h-1.5 rounded-full bg-teal-400" />
            AI Intake Studio
          </div>
          <h1 className="text-[22px] sm:text-[26px] font-semibold text-slate-50 tracking-tight leading-tight">
            Intelligent Safety Case Extraction
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Split-screen human-in-the-loop intake with verbatim evidence grounding and live duplicate screening.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#0B121D] border border-slate-500/15 text-[11px] font-mono">
            {[
              { step: 1, label: "Ingest" },
              { step: 2, label: "Extract" },
              { step: 3, label: "Review" },
            ].map((item, i) => {
              const active = pipelineStep >= item.step;
              return (
                <div key={item.step} className="flex items-center gap-2">
                  <span
                    className={`flex items-center gap-1.5 ${
                      active ? "text-teal-300" : "text-slate-600"
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded-full text-[9px] flex items-center justify-center border ${
                        active
                          ? "bg-teal-500/20 border-teal-400/50 text-teal-200"
                          : "border-slate-700 text-slate-600"
                      }`}
                    >
                      {item.step}
                    </span>
                    {item.label}
                  </span>
                  {i < 2 && <span className="text-slate-700">→</span>}
                </div>
              );
            })}
          </div>

          <motion.div
            whileHover={prefersReduced ? undefined : { y: -0.5, scale: 1.015 }}
            whileTap={prefersReduced ? undefined : { scaleX: 1.02, scaleY: 0.96 }}
            transition={SPRING_TACTILE}
          >
            <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg vs-input hover:border-teal-400/35 text-xs font-medium text-slate-200 transition-colors">
              <Upload className="w-3.5 h-3.5 text-teal-300" />
              Upload TXT / CSV / PDF
              <input type="file" accept=".txt,.csv,.pdf" className="hidden" onChange={handleFileUpload} />
            </label>
          </motion.div>
        </div>
      </div>

      {/* Preloaded Demo Scenarios */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {SAMPLE_REPORTS.map((sample) => {
          const isSelected = selectedSampleId === sample.id;
          return (
            <motion.button
              key={sample.id}
              whileHover={prefersReduced ? undefined : { y: -1.5 }}
              whileTap={prefersReduced ? undefined : { scaleX: 1.01, scaleY: 0.985 }}
              transition={SPRING_TACTILE}
              onClick={() => {
                setSelectedSampleId(sample.id);
                setNarrative(sample.narrative);
                setSource(sample.source);
                setExtracted(null);
                setDuplicatePreview([]);
              }}
              className="relative text-left vs-panel rounded-xl p-3.5 transition-colors hover:border-teal-400/30"
            >
              {isSelected && (
                <motion.span
                  layoutId="sample-card-active"
                  transition={SPRING_SNAPPY}
                  className="pointer-events-none absolute inset-0 rounded-xl border border-teal-400/60 bg-teal-500/[0.06] shadow-[0_0_24px_-8px_rgba(20,184,166,0.5)]"
                />
              )}
              <div className="relative z-10">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-teal-300">
                    {sample.badge}
                  </span>
                  <FileText className={`w-3.5 h-3.5 ${isSelected ? "text-teal-300" : "text-slate-600"}`} />
                </div>
                <div className="text-xs font-semibold text-slate-100">{sample.title}</div>
                <div className="text-[11px] text-slate-400 mt-1 line-clamp-2 leading-relaxed">{sample.description}</div>
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Split-Screen Extraction Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Left: Raw Report & Verbatim Evidence */}
        <div className="vs-panel rounded-2xl p-5 flex flex-col space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              <span className="font-mono text-[10px] text-teal-300 px-1.5 py-0.5 rounded bg-teal-500/12 border border-teal-400/25">
                01
              </span>
              Unstructured Safety Report
            </h2>
            <select
              value={source}
              onChange={(e) => setSource(e.target.value)}
              className="vs-input text-xs rounded-lg px-2.5 py-1"
            >
              <option value="PHYSICIAN">Physician</option>
              <option value="PATIENT">Patient</option>
              <option value="PHARMACIST">Pharmacist</option>
              <option value="LITERATURE">Literature</option>
              <option value="CSV_IMPORT">CSV Import</option>
              <option value="PDF_UPLOAD">PDF Upload</option>
            </select>
          </div>

          <div className="relative">
            <textarea
              rows={8}
              value={narrative}
              onChange={(e) => setNarrative(e.target.value)}
              placeholder="Paste an unstructured adverse event narrative here..."
              className="vs-input w-full text-xs leading-relaxed p-3.5 rounded-xl font-normal"
            />
            <ExtractionScanOverlay active={extracting} />
          </div>

          <div className="relative">
            <TactileButton
              windUp
              onClick={handleExtract}
              disabled={extracting}
              className="group w-full py-2.5 rounded-xl bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-400 hover:to-cyan-400 disabled:opacity-55 text-[#041216] text-xs font-semibold flex items-center justify-center gap-2 shadow-[0_0_26px_-6px_rgba(20,184,166,0.65)] transition-all"
            >
              {extracting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Running Structured Extraction & Similarity Scan...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 transition-transform duration-200 group-hover:rotate-12 group-hover:scale-110" />
                  Extract Structured Case & Check Duplicates
                </>
              )}
            </TactileButton>
            <SuccessBurst active={extractBurst} />
          </div>

          <AnimatePresence>
            {extracted && extracted.sourceReferences.length > 0 && (
              <motion.div
                initial={prefersReduced ? false : { opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.28, ease: EASE_OUT_EXPO }}
                className="overflow-hidden pt-3 border-t border-slate-500/15 space-y-2"
              >
                <div className="text-[10px] font-mono font-semibold text-slate-400 uppercase tracking-[0.14em]">
                  Supporting Source Evidence
                </div>
                <div className="space-y-1.5">
                  {extracted.sourceReferences.map((ref, idx) => (
                    <motion.div
                      key={`${ref.field}-${idx}`}
                      initial={prefersReduced ? false : { opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        duration: 0.22,
                        delay: Math.min(idx * 0.045, 0.28),
                        ease: EASE_OUT_EXPO,
                      }}
                      className="text-[11px] bg-[#080E17] border border-slate-500/16 border-l-2 border-l-teal-400/70 rounded-lg px-3 py-2"
                    >
                      <span className="font-mono text-teal-300 font-medium mr-2">{ref.field}</span>
                      <span className="text-slate-300">&ldquo;{ref.quote}&rdquo;</span>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right: Structured Human-Reviewed Output */}
        <div className="vs-panel rounded-2xl p-5 flex flex-col space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              <span className="font-mono text-[10px] text-teal-300 px-1.5 py-0.5 rounded bg-teal-500/12 border border-teal-400/25">
                02
              </span>
              Structured Safety Case
            </h2>
            <AnimatePresence>
              {extractionMode && (
                <motion.span
                  initial={prefersReduced ? false : { scale: 0.88, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
                  className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-md bg-teal-500/10 text-teal-300 border border-teal-400/25"
                >
                  {extractionMode === "GEMINI_AI" ? "GEMINI 2.5 FLASH" : "DEMO MODE · DETERMINISTIC"}
                </motion.span>
              )}
            </AnimatePresence>
          </div>

          <AnimatePresence mode="wait">
            {!extracted ? (
              <motion.div
                key="empty-state"
                initial={prefersReduced ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                className="flex-1 flex flex-col items-center justify-center py-20 text-center"
              >
                <div className="w-12 h-12 rounded-2xl bg-slate-800/60 border border-slate-500/20 flex items-center justify-center mb-3">
                  <Sparkles className="w-5 h-5 text-slate-500" />
                </div>
                <p className="text-xs font-medium text-slate-300">Awaiting Extraction</p>
                <p className="text-[11px] text-slate-500 mt-1 max-w-xs leading-relaxed">
                  Choose a scenario above or paste a report narrative, then run extraction to inspect structured fields and duplicate signals.
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="extracted-form"
                initial={prefersReduced ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.28, ease: EASE_OUT_EXPO }}
                className="space-y-4"
              >
                {extracted.missingFields.length > 0 && (
                  <motion.div
                    initial={prefersReduced ? false : { opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-500/10 border border-amber-400/30 text-amber-200 text-xs"
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                    <div>
                      <span className="font-semibold">Missing fields flagged:</span>{" "}
                      <span className="font-mono text-[11px]">{extracted.missingFields.join(", ")}</span>. Zero hallucination — human follow-up required.
                    </div>
                  </motion.div>
                )}

                {duplicatePreview.length > 0 && (
                  <motion.div
                    initial={prefersReduced ? false : { opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.28, delay: 0.05, ease: EASE_OUT_EXPO }}
                    className="p-3.5 rounded-xl bg-gradient-to-r from-teal-500/14 to-cyan-500/8 border border-teal-400/40 text-slate-100 text-xs flex items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-1.5 font-semibold text-teal-300">
                        <GitCompareArrows className="w-4 h-4" />
                        Potential Duplicate Intercepted
                      </div>
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        Matches existing{" "}
                        <Link href={`/cases/${duplicatePreview[0].caseId}`} className="font-mono font-semibold text-teal-300 underline">
                          {duplicatePreview[0].caseNumber}
                        </Link>{" "}
                        ({duplicatePreview[0].suspectedMedication} · {duplicatePreview[0].reportedReaction}).
                      </p>
                    </div>
                    <MiniRadialRing percentage={duplicatePreview[0].score} size={50} strokeWidth={4} color="#2DD4BF" />
                  </motion.div>
                )}

                <div className="grid grid-cols-2 gap-3 text-xs">
                  {[
                    {
                      label: "Suspected Medication",
                      input: (
                        <input
                          value={extracted.suspectedMedication}
                          onChange={(e) => setExtracted({ ...extracted, suspectedMedication: e.target.value })}
                          className="vs-input w-full px-3 py-2 rounded-lg text-xs"
                        />
                      ),
                    },
                    {
                      label: "Reported Reaction",
                      input: (
                        <input
                          value={extracted.reportedReaction}
                          onChange={(e) => setExtracted({ ...extracted, reportedReaction: e.target.value })}
                          className="vs-input w-full px-3 py-2 rounded-lg text-xs"
                        />
                      ),
                    },
                    {
                      label: "Patient Age",
                      input: (
                        <input
                          type="number"
                          value={extracted.patientAge ?? ""}
                          placeholder="Not reported"
                          onChange={(e) =>
                            setExtracted({
                              ...extracted,
                              patientAge: e.target.value ? parseInt(e.target.value, 10) : null,
                            })
                          }
                          className="vs-input w-full px-3 py-2 rounded-lg text-xs font-mono"
                        />
                      ),
                    },
                    {
                      label: "Patient Gender",
                      input: (
                        <select
                          value={extracted.patientGender ?? ""}
                          onChange={(e) =>
                            setExtracted({
                              ...extracted,
                              patientGender: (e.target.value || null) as ExtractedCase["patientGender"],
                            })
                          }
                          className="vs-input w-full px-3 py-2 rounded-lg text-xs"
                        >
                          <option value="">Not reported</option>
                          <option value="Female">Female</option>
                          <option value="Male">Male</option>
                          <option value="Other">Other</option>
                          <option value="Unknown">Unknown</option>
                        </select>
                      ),
                    },
                    {
                      label: "Event Date",
                      input: (
                        <input
                          type="date"
                          value={extracted.eventDate ?? ""}
                          onChange={(e) => setExtracted({ ...extracted, eventDate: e.target.value || null })}
                          className="vs-input w-full px-3 py-2 rounded-lg text-xs font-mono"
                        />
                      ),
                    },
                    {
                      label: "Seriousness",
                      input: (
                        <select
                          value={extracted.seriousness}
                          onChange={(e) =>
                            setExtracted({
                              ...extracted,
                              seriousness: e.target.value as ExtractedCase["seriousness"],
                            })
                          }
                          className="vs-input w-full px-3 py-2 rounded-lg text-xs"
                        >
                          <option value="SERIOUS">Serious</option>
                          <option value="NON_SERIOUS">Non-serious</option>
                          <option value="UNKNOWN">Unknown</option>
                        </select>
                      ),
                    },
                    {
                      label: "Reporter Name",
                      input: (
                        <input
                          value={extracted.reporterName ?? ""}
                          placeholder="Not reported"
                          onChange={(e) => setExtracted({ ...extracted, reporterName: e.target.value || null })}
                          className="vs-input w-full px-3 py-2 rounded-lg text-xs"
                        />
                      ),
                    },
                    {
                      label: "Country",
                      input: (
                        <input
                          value={extracted.country ?? ""}
                          placeholder="Not reported"
                          onChange={(e) => setExtracted({ ...extracted, country: e.target.value || null })}
                          className="vs-input w-full px-3 py-2 rounded-lg text-xs"
                        />
                      ),
                    },
                  ].map((field, idx) => (
                    <motion.label
                      key={field.label}
                      initial={prefersReduced ? false : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.22, delay: idx * 0.025, ease: EASE_OUT_EXPO }}
                      className="space-y-1"
                    >
                      <span className="text-[10.5px] font-mono uppercase tracking-wider text-slate-400">
                        {field.label}
                      </span>
                      {field.input}
                    </motion.label>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-500/15">
                  <div className="flex items-center gap-2 text-xs text-slate-300">
                    <CheckCircle2 className="w-4 h-4 text-teal-400" />
                    <span>Confidence:</span>
                    <strong className="font-mono text-teal-300">
                      <AnimatedNumber value={Math.round(extracted.confidence * 100)} suffix="%" duration={0.5} />
                    </strong>
                  </div>
                  <div className="relative">
                    <TactileButton
                      windUp
                      onClick={handleSaveCase}
                      disabled={saving}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#142032] hover:bg-[#1A2A42] border border-teal-400/40 disabled:opacity-55 text-teal-200 text-xs font-semibold shadow-[0_0_20px_-6px_rgba(20,184,166,0.45)] transition-all"
                    >
                      {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                      Save Case & Screen Duplicates
                    </TactileButton>
                    <SuccessBurst active={saveBurst} />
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
