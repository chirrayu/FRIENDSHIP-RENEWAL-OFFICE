"use client";

import { motion, useReducedMotion, useScroll, useSpring } from "framer-motion";

/**
 * Slim top bureaucratic scroll-progress bar driven by Framer Motion useScroll.
 */
export function ScrollProgressBar() {
  const shouldReduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 30,
    restDelta: 0.001,
  });

  if (shouldReduceMotion) return null;

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="pointer-events-none fixed left-0 right-0 top-0 z-50 h-[2px] origin-left bg-[#F04438] shadow-[0_0_10px_rgba(240,68,56,0.7)]"
    />
  );
}
