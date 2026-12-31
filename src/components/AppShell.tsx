"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  BarChart3,
  Box,
  FilePlus2,
  FolderKanban,
  GitCompareArrows,
  Menu,
  Search,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";
import { Logo } from "./Logo";
import { CopilotDrawer } from "./CopilotDrawer";
import {
  EASE_OUT_EXPO,
  MagneticButton,
  SPRING_SETTLE,
  SPRING_SNAPPY,
  SPRING_TACTILE,
} from "./MotionPrimitives";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Overview", icon: Box },
  { href: "/dashboard", label: "Command", icon: Activity },
  { href: "/intake", label: "AI Intake", icon: FilePlus2 },
  { href: "/duplicates", label: "Duplicates", icon: GitCompareArrows },
  { href: "/cases", label: "Cases", icon: FolderKanban },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const prefersReduced = useReducedMotion();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [copilotOpen, setCopilotOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = searchQuery.trim();
    if (q) {
      router.push(`/cases?search=${encodeURIComponent(q)}`);
      setSearchQuery("");
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-[#060A0F] vs-ambient-bg text-[#F1F5F9]">
        {/* Sleek Top Command Navigation Bar (replaces oversized generic sidebar) */}
        <header className="sticky top-0 z-40 h-16 border-b border-slate-500/15 bg-[#070C14]/82 backdrop-blur-xl no-print">
          <div className="h-full max-w-[1440px] mx-auto px-4 lg:px-6 flex items-center justify-between gap-4">
            {/* Left: Brand Mark */}
            <div className="flex items-center gap-3 shrink-0">
              <button
                onClick={() => setMobileOpen(true)}
                className="lg:hidden p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800/70 transition-colors"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <Link href="/" className="group focus:outline-none">
                <Logo />
              </Link>
            </div>

            {/* Center: Segmented Pill Navigation with Shared Active Glow */}
            <nav
              aria-label="Primary navigation"
              className="hidden lg:flex items-center gap-0.5 p-1 rounded-xl bg-[#0B121D]/90 border border-slate-500/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]"
            >
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "relative flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-[12.5px] font-medium transition-colors whitespace-nowrap",
                      active ? "text-teal-200" : "text-slate-400 hover:text-slate-100"
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="top-nav-pill"
                        transition={SPRING_SNAPPY}
                        className="absolute inset-0 rounded-lg bg-gradient-to-b from-teal-500/20 to-teal-500/10 border border-teal-400/35 shadow-[0_0_18px_-4px_rgba(20,184,166,0.45)]"
                      />
                    )}
                    <Icon className={cn("relative z-10 w-3.5 h-3.5", active ? "text-teal-300" : "")} />
                    <span className="relative z-10">{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            {/* Right: Search + Status + AI Copilot */}
            <div className="flex items-center gap-2.5 flex-1 lg:flex-initial justify-end">
              <form onSubmit={handleSearch} className="relative hidden sm:block w-full max-w-[230px] group">
                <Search className="w-3.5 h-3.5 text-slate-500 group-focus-within:text-teal-300 transition-colors absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search cases, drugs..."
                  className="vs-input w-full pl-8 pr-3 py-1.5 text-xs rounded-lg"
                />
              </form>

              <div className="hidden xl:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-500/8 border border-emerald-400/20 text-[10.5px] font-mono text-emerald-300 whitespace-nowrap shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-teal-400 vs-live-dot shrink-0" />
                <span>LIVE DB</span>
              </div>

              <MagneticButton
                onClick={() => setCopilotOpen(true)}
                className="group relative inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#2DD4BF] hover:bg-[#5EEAD4] text-[#041216] text-xs font-semibold shadow-[0_0_24px_-4px_rgba(45,212,191,0.58)] transition-colors whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5 transition-transform duration-200 group-hover:rotate-12 group-hover:scale-110" />
                <span>AI Copilot</span>
              </MagneticButton>
            </div>
          </div>
        </header>

        {/* Mobile Slide-Over Navigation */}
        <AnimatePresence>
          {mobileOpen && (
            <div className="fixed inset-0 z-50 lg:hidden flex">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="fixed inset-0 bg-black/65 backdrop-blur-xs"
                onClick={() => setMobileOpen(false)}
              />
              <motion.div
                initial={{ x: "-100%" }}
                animate={{ x: 0 }}
                exit={{ x: "-100%" }}
                transition={SPRING_SETTLE}
                className="relative z-10 w-64 bg-[#090F18] border-r border-slate-500/20 p-4 flex flex-col shadow-2xl"
              >
                <div className="flex items-center justify-between mb-6 pb-3 border-b border-slate-500/15">
                  <Logo />
                  <button
                    onClick={() => setMobileOpen(false)}
                    className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800/80"
                    aria-label="Close menu"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <nav className="space-y-1 flex-1">
                  {NAV_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className={cn(
                          "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                          active
                            ? "bg-teal-500/15 text-teal-200 border border-teal-400/30"
                            : "text-slate-400 hover:text-white hover:bg-slate-800/60 border border-transparent"
                        )}
                      >
                        <Icon className="w-4 h-4" />
                        {item.label}
                      </Link>
                    );
                  })}
                </nav>
                <div className="pt-3 border-t border-slate-500/15 text-[11px] text-amber-300/90 flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>Educational prototype using synthetic data only.</span>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Main Command Workspace */}
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 lg:px-6 py-5 lg:py-6">
          <motion.div
            key={pathname}
            initial={prefersReduced ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: EASE_OUT_EXPO }}
          >
            {children}
          </motion.div>
        </main>

        {/* Minimal Enterprise Footer Strip */}
        <footer className="border-t border-slate-500/12 bg-[#060A0F]/80 no-print">
          <div className="max-w-[1440px] mx-auto px-4 lg:px-6 py-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-400/80" />
              <span>
                <strong className="text-slate-300 font-medium">Educational Prototype:</strong>{" "}
                Synthetic patient data only. Not clinically validated or regulatory compliant (FDA/EMA/ICH E2B).
              </span>
            </div>
            <div className="flex items-center gap-3 font-mono text-[10.5px]">
              <motion.span whileHover={prefersReduced ? undefined : { scale: 1.04 }} transition={SPRING_TACTILE}>
                <Link href="/intake" className="text-slate-400 hover:text-teal-300 transition-colors">
                  Demo Mode Ready
                </Link>
              </motion.span>
              <span className="text-slate-700">·</span>
              <span className="text-slate-500">VigiSense AI v1.0</span>
            </div>
          </div>
        </footer>

        <CopilotDrawer open={copilotOpen} onClose={() => setCopilotOpen(false)} />
      </div>
    </MotionConfig>
  );
}
