"use client";

import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { STATUS_LABELS, type CaseStatus, type SeriousnessLevel } from "@/lib/types";
import { EASE_OUT_EXPO } from "./MotionPrimitives";

export function StatusBadge({ status }: { status: CaseStatus | string }) {
  const prefersReduced = useReducedMotion();
  const styles: Record<string, string> = {
    RECEIVED: "bg-slate-500/12 text-slate-300 border-slate-500/25",
    EXTRACTED: "bg-sky-500/12 text-sky-300 border-sky-400/28",
    UNDER_REVIEW: "bg-amber-500/12 text-amber-300 border-amber-400/28",
    APPROVED: "bg-teal-500/14 text-teal-300 border-teal-400/32",
    FOLLOW_UP_REQUIRED: "bg-rose-500/14 text-rose-300 border-rose-400/30",
  };
  const label = STATUS_LABELS[status as CaseStatus] ?? status;
  return (
    <motion.span
      key={status}
      initial={prefersReduced ? false : { scale: 0.92, opacity: 0.65 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
      className={cn(
        "inline-flex items-center px-2 py-0.5 rounded-md text-[10.5px] font-medium border whitespace-nowrap transition-colors duration-200 tracking-wide",
        styles[status] ?? "bg-slate-500/12 text-slate-300 border-slate-500/25"
      )}
    >
      {label}
    </motion.span>
  );
}

export function SeriousnessBadge({ level }: { level: SeriousnessLevel | string }) {
  if (level === "SERIOUS") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10.5px] font-medium bg-rose-500/14 text-rose-300 border border-rose-400/30 whitespace-nowrap tracking-wide">
        <span className="relative inline-flex w-1.5 h-1.5 rounded-full bg-rose-400 vs-serious-pulse" />
        Serious
      </span>
    );
  }
  if (level === "NON_SERIOUS") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10.5px] font-medium bg-emerald-500/12 text-emerald-300 border border-emerald-400/25 whitespace-nowrap tracking-wide">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
        Non-serious
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10.5px] font-medium bg-slate-500/12 text-slate-400 border border-slate-500/25 whitespace-nowrap tracking-wide">
      <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
      Unknown
    </span>
  );
}
