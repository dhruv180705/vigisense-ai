"use client";

import { createContext, useCallback, useContext, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { EASE_OUT_EXPO, SPRING_SETTLE } from "./MotionPrimitives";

interface ToastItem {
  id: number;
  message: string;
  type: "success" | "error" | "info";
}

interface ToastContextValue {
  toast: (message: string, type?: "success" | "error" | "info") => void;
}

const ToastContext = createContext<ToastContextValue>({ toast: () => {} });

export function useToast() {
  return useContext(ToastContext);
}

const TOAST_DURATION = 4200;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const prefersReduced = useReducedMotion();
  const [items, setItems] = useState<ToastItem[]>([]);

  const toast = useCallback((message: string, type: "success" | "error" | "info" = "success") => {
    const id = Date.now() + Math.random();
    setItems((prev) => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => {
      setItems((prev) => prev.filter((item) => item.id !== id));
    }, TOAST_DURATION);
  }, []);

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="fixed top-[74px] right-5 z-[60] flex flex-col gap-2 max-w-sm w-full pointer-events-none no-print">
        <AnimatePresence initial={false}>
          {items.map((item) => {
            const accent =
              item.type === "success"
                ? "bg-teal-400"
                : item.type === "error"
                ? "bg-rose-400"
                : "bg-sky-400";
            return (
              <motion.div
                key={item.id}
                layout
                initial={
                  prefersReduced
                    ? { opacity: 0 }
                    : { opacity: 0, x: 28, y: 18, scale: 0.92 }
                }
                animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                exit={
                  prefersReduced
                    ? { opacity: 0 }
                    : { opacity: 0, x: 32, scale: 0.95, transition: { duration: 0.18 } }
                }
                transition={SPRING_SETTLE}
                className="relative overflow-hidden pointer-events-auto flex items-start gap-2.5 px-4 py-3 rounded-xl bg-[#0B1320]/95 backdrop-blur-xl text-slate-100 text-xs shadow-[0_18px_45px_-12px_rgba(0,0,0,0.85)] border border-slate-500/25"
              >
                {item.type === "success" && (
                  <motion.span
                    initial={prefersReduced ? false : { scale: 0.6, rotate: -15 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ duration: 0.3, ease: EASE_OUT_EXPO }}
                  >
                    <CheckCircle2 className="w-4 h-4 text-teal-300 shrink-0 mt-0.5" />
                  </motion.span>
                )}
                {item.type === "error" && <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />}
                {item.type === "info" && <Info className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />}
                <span className="flex-1 leading-relaxed">{item.message}</span>
                <button
                  onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
                  className="text-slate-400 hover:text-white transition-colors"
                  aria-label="Dismiss notification"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
                {!prefersReduced && (
                  <motion.span
                    initial={{ scaleX: 1 }}
                    animate={{ scaleX: 0 }}
                    transition={{ duration: TOAST_DURATION / 1000, ease: "linear" }}
                    className={`absolute bottom-0 left-0 right-0 h-[2px] origin-left ${accent} opacity-80`}
                  />
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
