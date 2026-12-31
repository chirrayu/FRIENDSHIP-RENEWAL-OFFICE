"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useFROExperience } from "@/components/ExperienceProvider";
import { OfficialStamp, type StampVariant } from "@/components/OfficialStamp";

interface AnimatedStampProps {
  label: StampVariant | string;
  tone?: "red" | "success" | "warning" | "muted";
  tilt?: "left" | "right" | "none";
  size?: "sm" | "md" | "lg" | "xl";
  animateSlam?: boolean;
  interactive?: boolean;
  className?: string;
}

/**
 * Interactive stamp wrapper that triggers a satisfying ink-slam animation,
 * subtle ink shockwave pulse, and optional click sound.
 */
export function AnimatedStamp({
  label,
  tone = "red",
  tilt = "left",
  size = "md",
  animateSlam = false,
  interactive = true,
  className = "",
}: AnimatedStampProps) {
  const [slamCount, setSlamCount] = useState(0);
  const shouldReduceMotion = useReducedMotion();
  const { playSound, registerStampPoke } = useFROExperience();

  const ringColor =
    tone === "success"
      ? "border-[#64C78B]/60"
      : tone === "warning"
      ? "border-[#E5B85C]/60"
      : tone === "muted"
      ? "border-[#A6A39D]/50"
      : "border-[#F04438]/70";

  return (
    <motion.button
      type="button"
      data-cursor={interactive ? "stamp" : undefined}
      data-cursor-label={interactive ? "RESTAMP" : undefined}
      aria-label={`${label} official stamp`}
      onClick={() => {
        if (!interactive) return;
        setSlamCount((c) => c + 1);
        playSound("stamp");
        registerStampPoke();
      }}
      whileHover={
        shouldReduceMotion || !interactive
          ? undefined
          : { scale: 1.08, rotate: -2 }
      }
      whileTap={
        shouldReduceMotion || !interactive ? undefined : { scale: 0.86 }
      }
      className={`relative inline-block cursor-pointer rounded bg-transparent p-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F04438] ${className}`}
    >
      {slamCount > 0 && !shouldReduceMotion && (
        <motion.span
          key={`ring-${slamCount}`}
          aria-hidden="true"
          initial={{ opacity: 0.75, scale: 0.85 }}
          animate={{ opacity: 0, scale: 1.45 }}
          transition={{ duration: 0.42, ease: "easeOut" }}
          className={`pointer-events-none absolute inset-0 rounded border-2 ${ringColor}`}
        />
      )}

      <OfficialStamp
        key={slamCount}
        label={label}
        tone={tone}
        tilt={tilt}
        size={size}
        animateSlam={animateSlam || slamCount > 0}
      />
    </motion.button>
  );
}
