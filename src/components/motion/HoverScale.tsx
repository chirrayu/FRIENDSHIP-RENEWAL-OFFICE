"use client";

import { motion, useReducedMotion } from "framer-motion";

interface HoverScaleProps {
  children: React.ReactNode;
  className?: string;
  scale?: number;
  lift?: number;
  cursorLabel?: string;
}

/**
 * Spring-driven hover lift and mobile tap feedback container for secondary cards.
 */
export function HoverScale({
  children,
  className = "",
  scale = 1.015,
  lift = -3,
  cursorLabel,
}: HoverScaleProps) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.div
      data-cursor={cursorLabel ? "card" : undefined}
      data-cursor-label={cursorLabel}
      whileHover={shouldReduceMotion ? undefined : { scale, y: lift }}
      whileTap={shouldReduceMotion ? undefined : { scale: 0.985 }}
      transition={{ type: "spring", stiffness: 360, damping: 26 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
