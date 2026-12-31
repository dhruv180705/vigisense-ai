"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Sparkles, X, Send, Loader2, ArrowUpRight, Database } from "lucide-react";
import {
  EASE_OUT_EXPO,
  SPRING_SETTLE,
  SPRING_TACTILE,
  TactileButton,
} from "./MotionPrimitives";

interface Message {
  role: "user" | "assistant";
  text: string;
  highlights?: Array<{ label: string; value: string }>;
  caseRefs?: Array<{ id: string; caseNumber: string; medication: string; reaction: string; status: string }>;
  mode?: string;
}

const PROMPTS = [
  "Which medications have the highest number of reports?",
  "Summarize this month's incoming safety cases.",
  "Show cases requiring further review.",
  "Identify frequently reported reactions.",
  "Explain why two cases were flagged as potential duplicates.",
];

export function CopilotDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const prefersReduced = useReducedMotion();
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      text: "Ask me about stored safety cases, top reported medications, serious events, pending reviews, or duplicate matches. Every response is grounded strictly in the live VigiSense database.",
      mode: "DATABASE_GROUNDED_DETERMINISTIC",
    },
  ]);

  async function ask(queryText: string) {
    const q = queryText.trim();
    if (!q || loading) return;
    setMessages((prev) => [...prev, { role: "user", text: q }]);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/copilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Query failed");
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: data.answer,
          highlights: data.highlights,
          caseRefs: data.caseRefs,
          mode: data.mode,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: "Unable to query the database right now. Please try again." },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end no-print">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-label="AI Safety Copilot"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={SPRING_SETTLE}
            className="relative z-10 w-full max-w-[440px] bg-[#080E17]/95 backdrop-blur-2xl h-full border-l border-teal-400/20 shadow-[-20px_0_60px_-20px_rgba(0,0,0,0.85)] flex flex-col"
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-slate-500/15 flex items-center justify-between bg-gradient-to-r from-teal-500/10 via-transparent to-transparent">
              <div className="flex items-center gap-3">
                <motion.div
                  initial={prefersReduced ? false : { rotate: -14, scale: 0.85 }}
                  animate={{ rotate: 0, scale: 1 }}
                  transition={SPRING_TACTILE}
                  className="w-8 h-8 rounded-lg bg-teal-500/15 border border-teal-400/35 flex items-center justify-center shadow-[0_0_18px_-4px_rgba(45,212,191,0.5)]"
                >
                  <Sparkles className="w-4 h-4 text-teal-300" />
                </motion.div>
                <div>
                  <h2 className="text-sm font-semibold text-slate-100 leading-tight">AI Safety Copilot</h2>
                  <p className="text-[10.5px] font-mono text-teal-300/80 flex items-center gap-1.5 mt-0.5">
                    <Database className="w-3 h-3" /> Grounded Prisma Queries
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800/80 rounded-lg transition-colors"
                aria-label="Close copilot"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Conversation Stream */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {messages.map((m, idx) => (
                <motion.div
                  key={idx}
                  initial={prefersReduced ? false : { opacity: 0, y: 8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
                  className={m.role === "user" ? "flex justify-end" : "flex justify-start"}
                >
                  <div
                    className={
                      m.role === "user"
                        ? "bg-gradient-to-br from-teal-500/22 to-cyan-500/15 border border-teal-400/30 text-slate-100 text-xs px-3.5 py-2.5 rounded-xl rounded-br-sm max-w-[85%] leading-relaxed"
                        : "bg-[#0D1522] border border-slate-500/16 text-slate-300 text-xs px-4 py-3 rounded-xl rounded-bl-sm max-w-[96%] space-y-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]"
                    }
                  >
                    <p
                      className="leading-relaxed [&_strong]:text-slate-100 [&_strong]:font-semibold"
                      dangerouslySetInnerHTML={{
                        __html: m.text.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>"),
                      }}
                    />
                    {m.highlights && m.highlights.length > 0 && (
                      <div className="grid grid-cols-2 gap-1.5 pt-1">
                        {m.highlights.map((h, hIdx) => (
                          <motion.div
                            key={h.label}
                            initial={prefersReduced ? false : { opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                              duration: 0.22,
                              delay: Math.min(hIdx * 0.04, 0.2),
                              ease: EASE_OUT_EXPO,
                            }}
                            className="bg-[#080E17] border border-slate-500/16 rounded-lg px-2.5 py-2"
                          >
                            <div className="text-[10px] text-slate-400 truncate">{h.label}</div>
                            <div className="text-xs font-mono font-semibold text-teal-300 mt-0.5">{h.value}</div>
                          </motion.div>
                        ))}
                      </div>
                    )}
                    {m.caseRefs && m.caseRefs.length > 0 && (
                      <div className="space-y-1.5 pt-2 border-t border-slate-500/14">
                        <div className="text-[9.5px] font-mono font-medium text-slate-500 uppercase tracking-[0.12em]">
                          Referenced Cases
                        </div>
                        {m.caseRefs.map((ref, rIdx) => (
                          <motion.div
                            key={ref.id}
                            initial={prefersReduced ? false : { opacity: 0, x: -6 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{
                              duration: 0.2,
                              delay: Math.min(rIdx * 0.045, 0.22),
                              ease: EASE_OUT_EXPO,
                            }}
                          >
                            <Link
                              href={`/cases/${ref.id}`}
                              onClick={onClose}
                              className="group flex items-center justify-between bg-[#080E17] hover:bg-teal-500/10 border border-slate-500/16 hover:border-teal-400/35 rounded-lg px-2.5 py-2 transition-colors"
                            >
                              <div className="min-w-0">
                                <span className="font-mono font-medium text-teal-300">{ref.caseNumber}</span>
                                <span className="text-slate-400 ml-2 truncate">
                                  {ref.medication} · {ref.reaction}
                                </span>
                              </div>
                              <ArrowUpRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-teal-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
                            </Link>
                          </motion.div>
                        ))}
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
              {loading && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center gap-2 text-xs text-teal-300/90 font-mono"
                >
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Querying safety case store...
                </motion.div>
              )}
            </div>

            {/* Suggested Prompts */}
            <div className="px-5 py-3 border-t border-slate-500/12 bg-[#060B12]/70">
              <div className="text-[9.5px] font-mono uppercase tracking-[0.12em] text-slate-500 mb-2">
                Quick Intelligence Queries
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PROMPTS.slice(0, 3).map((p) => (
                  <TactileButton
                    key={p}
                    subtle
                    type="button"
                    onClick={() => ask(p)}
                    className="text-[11px] bg-[#0D1522] hover:bg-teal-500/12 hover:border-teal-400/35 text-slate-300 border border-slate-500/20 rounded-lg px-2.5 py-1.5 transition-colors text-left"
                  >
                    {p}
                  </TactileButton>
                ))}
              </div>
            </div>

            {/* Query Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                ask(input);
              }}
              className="p-4 border-t border-slate-500/15 flex items-center gap-2 bg-[#080E17]"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about cases, drugs, or duplicates..."
                className="vs-input flex-1 text-xs px-3.5 py-2.5 rounded-lg"
              />
              <TactileButton
                type="submit"
                disabled={loading || !input.trim()}
                className="px-3.5 py-2.5 rounded-lg bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-400 hover:to-cyan-400 disabled:opacity-40 text-[#041216] text-xs font-semibold flex items-center gap-1"
              >
                <Send className="w-3.5 h-3.5" />
              </TactileButton>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
