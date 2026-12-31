"use client";

import { useEffect, useRef, useState } from "react";
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useSpring,
  type HTMLMotionProps,
  type Transition,
} from "framer-motion";
import { cn } from "@/lib/utils";

/**
 * VigiSense AI — Obsidian Intelligence Motion Tokens
 */
export const EASE_OUT_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1];
export const EASE_IN_OUT_SMOOTH: [number, number, number, number] = [0.4, 0, 0.2, 1];

export const SPRING_SNAPPY: Transition = {
  type: "spring",
  stiffness: 460,
  damping: 34,
  mass: 0.7,
};

export const SPRING_SETTLE: Transition = {
  type: "spring",
  stiffness: 320,
  damping: 30,
  mass: 0.9,
};

export const SPRING_TACTILE: Transition = {
  type: "spring",
  stiffness: 560,
  damping: 28,
  mass: 0.55,
};

export function AnimatedNumber({
  value,
  decimals = 0,
  suffix = "",
  prefix = "",
  duration = 0.65,
  className,
}: {
  value: number | string | null | undefined;
  decimals?: number;
  suffix?: string;
  prefix?: string;
  duration?: number;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: "some" });
  const numericValue =
    typeof value === "number" && Number.isFinite(value)
      ? value
      : typeof value === "string" && value.trim() !== "" && !Number.isNaN(Number(value))
      ? Number(value)
      : null;

  const [display, setDisplay] = useState<string>(() => {
    if (numericValue === null) return value == null ? "—" : String(value);
    return `${prefix}${numericValue.toFixed(decimals)}${suffix}`;
  });
  const prevRef = useRef<number>(numericValue ?? 0);

  useEffect(() => {
    if (numericValue === null) {
      setDisplay(value == null ? "—" : String(value));
      return;
    }
    if (prefersReduced) {
      setDisplay(`${prefix}${numericValue.toFixed(decimals)}${suffix}`);
      prevRef.current = numericValue;
      return;
    }
    if (!inView && prevRef.current === numericValue) {
      setDisplay(`${prefix}${numericValue.toFixed(decimals)}${suffix}`);
      return;
    }

    const from = prevRef.current === numericValue ? 0 : prevRef.current;
    const controls = animate(from, numericValue, {
      duration,
      ease: EASE_OUT_EXPO,
      onUpdate: (latest) => {
        setDisplay(`${prefix}${latest.toFixed(decimals)}${suffix}`);
      },
      onComplete: () => {
        prevRef.current = numericValue;
        setDisplay(`${prefix}${numericValue.toFixed(decimals)}${suffix}`);
      },
    });
    return () => controls.stop();
  }, [numericValue, decimals, prefix, suffix, duration, prefersReduced, inView, value]);

  return (
    <span ref={ref} className={cn("tabular-nums inline-block", className)}>
      {display}
    </span>
  );
}

export function StaggerContainer({
  children,
  className,
  stagger = 0.045,
  delay = 0.02,
}: {
  children: React.ReactNode;
  className?: string;
  stagger?: number;
  delay?: number;
}) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.div
      initial={prefersReduced ? false : "hidden"}
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: prefersReduced ? 0 : stagger,
            delayChildren: prefersReduced ? 0 : delay,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className,
  y = 10,
}: {
  children: React.ReactNode;
  className?: string;
  y?: number;
}) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.div
      variants={{
        hidden: prefersReduced ? { opacity: 1 } : { opacity: 0, y },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.36, ease: EASE_OUT_EXPO },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface TactileButtonProps extends HTMLMotionProps<"button"> {
  windUp?: boolean;
  subtle?: boolean;
}

export function TactileButton({
  children,
  className,
  windUp = false,
  subtle = false,
  disabled,
  ...props
}: TactileButtonProps) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.button
      whileHover={
        disabled || prefersReduced
          ? undefined
          : windUp
          ? { y: -1, scale: 1.015, transition: SPRING_TACTILE }
          : { scale: subtle ? 1.008 : 1.012, transition: SPRING_TACTILE }
      }
      whileTap={
        disabled || prefersReduced
          ? undefined
          : subtle
          ? { scaleX: 1.012, scaleY: 0.975, y: 0.5, transition: { duration: 0.08 } }
          : { scaleX: 1.025, scaleY: 0.955, y: 1, transition: { duration: 0.08 } }
      }
      transition={SPRING_SNAPPY}
      disabled={disabled}
      className={className}
      {...props}
    >
      {children}
    </motion.button>
  );
}

export function SuccessBurst({
  active,
  className,
}: {
  active: boolean;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  if (!active || prefersReduced) return null;

  const rays = [0, 45, 90, 135, 180, 225, 270, 315];

  return (
    <span
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible", className)}
    >
      <motion.span
        initial={{ scale: 0.5, opacity: 0.85 }}
        animate={{ scale: 2.0, opacity: 0 }}
        transition={{ duration: 0.55, ease: EASE_OUT_EXPO }}
        className="w-10 h-10 rounded-full border-2 border-teal-400/90 shadow-[0_0_20px_rgba(45,212,191,0.5)]"
      />
      {rays.map((deg) => {
        const rad = (deg * Math.PI) / 180;
        const tx = Math.cos(rad) * 28;
        const ty = Math.sin(rad) * 28;
        return (
          <motion.span
            key={deg}
            initial={{ x: 0, y: 0, scale: 1, opacity: 0.95 }}
            animate={{ x: tx, y: ty, scale: 0.2, opacity: 0 }}
            transition={{ duration: 0.52, ease: EASE_OUT_EXPO }}
            className="absolute w-1.5 h-1.5 rounded-full bg-teal-300 shadow-[0_0_8px_rgba(45,212,191,0.8)]"
          />
        );
      })}
    </span>
  );
}

export function MiniRadialRing({
  percentage,
  size = 38,
  strokeWidth = 3.5,
  color = "#F43F5E",
}: {
  percentage: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
}) {
  const prefersReduced = useReducedMotion();
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percentage));
  const offset = circumference * (1 - clamped / 100);

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgba(148,163,184,0.16)" strokeWidth={strokeWidth} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={prefersReduced ? { strokeDashoffset: offset } : { strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.85, ease: EASE_OUT_EXPO }}
          style={{ filter: `drop-shadow(0 0 4px ${color}66)` }}
        />
      </svg>
      <span className="absolute text-[9px] font-mono font-semibold text-slate-200 tabular-nums">
        {Math.round(clamped)}%
      </span>
    </div>
  );
}

export function SimilarityArcGauge({
  score,
  size = 76,
  strokeWidth = 6,
}: {
  score: number;
  size?: number;
  strokeWidth?: number;
}) {
  const prefersReduced = useReducedMotion();
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const strokeColor = clamped >= 85 ? "#F43F5E" : clamped >= 70 ? "#F59E0B" : "#14B8A6";
  const targetOffset = circumference * (1 - clamped / 100);

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      aria-label={`Similarity score ${score.toFixed(1)} percent`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(148,163,184,0.14)"
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={prefersReduced ? { strokeDashoffset: targetOffset } : { strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: targetOffset }}
          transition={{ duration: 0.78, ease: EASE_OUT_EXPO }}
          style={{ filter: `drop-shadow(0 0 8px ${strokeColor}88)` }}
        />
      </svg>
      <div className="absolute flex flex-col items-center leading-none">
        <span className="text-[15px] font-mono font-semibold tabular-nums text-slate-50">
          <AnimatedNumber value={clamped} decimals={0} suffix="%" duration={0.6} />
        </span>
        <span className="text-[8.5px] font-mono uppercase tracking-wider text-slate-400 mt-0.5">
          Match
        </span>
      </div>
    </div>
  );
}

/**
 * Magnetic Hover Button — subtle pointer-attracting displacement with spring settle
 * and tactile squash/stretch feedback on press.
 */
interface MagneticButtonProps extends HTMLMotionProps<"button"> {
  strength?: number;
}

export function MagneticButton({
  children,
  className,
  strength = 0.24,
  disabled,
  onMouseMove,
  onMouseLeave,
  ...props
}: MagneticButtonProps) {
  const prefersReduced = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 320, damping: 22, mass: 0.45 });
  const springY = useSpring(y, { stiffness: 320, damping: 22, mass: 0.45 });

  function handleMove(e: React.MouseEvent<HTMLButtonElement>) {
    if (!prefersReduced && !disabled) {
      const rect = e.currentTarget.getBoundingClientRect();
      const offsetX = e.clientX - (rect.left + rect.width / 2);
      const offsetY = e.clientY - (rect.top + rect.height / 2);
      x.set(offsetX * strength);
      y.set(offsetY * strength);
    }
    onMouseMove?.(e);
  }

  function handleLeave(e: React.MouseEvent<HTMLButtonElement>) {
    x.set(0);
    y.set(0);
    onMouseLeave?.(e);
  }

  return (
    <motion.button
      style={prefersReduced ? undefined : { x: springX, y: springY }}
      whileTap={
        disabled || prefersReduced
          ? undefined
          : { scaleX: 1.03, scaleY: 0.95, transition: { duration: 0.08 } }
      }
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      disabled={disabled}
      className={className}
      {...props}
    >
      {children}
    </motion.button>
  );
}

/**
 * Interactive Cursor-Responsive Spotlight Card (CSS custom property driven, zero React re-renders).
 */
export function SpotlightCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();

  function handleMove(e: React.MouseEvent<HTMLDivElement>) {
    if (prefersReduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - rect.top}px`);
  }

  return (
    <div onMouseMove={handleMove} className={cn("vs-spotlight-card", className)}>
      {children}
    </div>
  );
}

export function ExtractionScanOverlay({ active }: { active: boolean }) {
  const prefersReduced = useReducedMotion();
  if (!active || prefersReduced) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 rounded-lg overflow-hidden border border-teal-400/40 bg-teal-500/[0.03]"
    >
      <motion.div
        initial={{ y: "-100%" }}
        animate={{ y: "300%" }}
        transition={{
          repeat: Infinity,
          duration: 1.35,
          ease: EASE_IN_OUT_SMOOTH,
        }}
        className="w-full h-16 bg-gradient-to-b from-transparent via-teal-400/22 to-teal-400/5 border-b border-teal-300/70 shadow-[0_6px_24px_rgba(45,212,191,0.35)]"
      />
    </div>
  );
}
