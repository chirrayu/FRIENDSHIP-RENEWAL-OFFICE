"use client";

import { motion, useReducedMotion } from "framer-motion";

export type StampVariant =
  | "APPROVED"
  | "REJECTED"
  | "EMOTIONAL DAMAGE"
  | "NO REFUNDS"
  | "OFFICIALLY"
  | "PENDING"
  | "EXPIRED";

interface OfficialStampProps {
  label: StampVariant | string;
  tone?: "red" | "success" | "warning" | "muted";
  tilt?: "left" | "right" | "none";
  animateSlam?: boolean;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}

const TONE_CLASSES: Record<NonNullable<OfficialStampProps["tone"]>, string> = {
  red: "border-[#F04438] text-[#F04438] bg-[#101010]/85 shadow-[0_0_24px_rgba(240,68,56,0.22)]",
  success:
    "border-[#64C78B] text-[#64C78B] bg-[#101010]/85 shadow-[0_0_20px_rgba(100,199,139,0.2)]",
  warning:
    "border-[#E5B85C] text-[#E5B85C] bg-[#101010]/85 shadow-[0_0_20px_rgba(229,184,92,0.18)]",
  muted: "border-[#A6A39D] text-[#A6A39D] bg-[#101010]/85",
};

const TILT_DEG: Record<NonNullable<OfficialStampProps["tilt"]>, number> = {
  left: -7,
  right: 7,
  none: 0,
};

const SIZE_CLASSES: Record<NonNullable<OfficialStampProps["size"]>, string> = {
  sm: "px-2 py-0.5 text-[10px] tracking-[0.14em]",
  md: "px-3 py-1 text-xs tracking-[0.16em]",
  lg: "px-4 py-1.5 text-sm tracking-[0.18em]",
  xl: "px-6 py-3 text-2xl tracking-[0.18em] sm:text-3xl",
};

/**
 * Official bureaucratic rubber-stamp component matching the FRO visual reference.
 */
export function OfficialStamp({
  label,
  tone = "red",
  tilt = "left",
  animateSlam = false,
  size = "md",
  className = "",
}: OfficialStampProps) {
  const shouldReduceMotion = useReducedMotion();
  const deg = TILT_DEG[tilt];

  if (!animateSlam || shouldReduceMotion) {
    return (
      <span
        style={{ transform: `rotate(${deg}deg)` }}
        className={`inline-block rounded border-2 font-mono font-semibold uppercase select-none ${TONE_CLASSES[tone]} ${SIZE_CLASSES[size]} ${className}`}
      >
        {label}
      </span>
    );
  }

  return (
    <motion.span
      initial={{ opacity: 0, scale: 1.8, rotate: deg - 8 }}
      animate={{ opacity: 1, scale: 1, rotate: deg }}
      transition={{ type: "spring", stiffness: 320, damping: 18 }}
      className={`inline-block rounded border-2 font-mono font-semibold uppercase select-none ${TONE_CLASSES[tone]} ${SIZE_CLASSES[size]} ${className}`}
    >
      {label}
    </motion.span>
  );
}
