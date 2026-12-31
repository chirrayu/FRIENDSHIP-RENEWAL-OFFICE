"use client";

import { useRef } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";

interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  direction?: "up" | "headline" | "scale" | "left" | "right";
}

/**
 * Restrained viewport reveal respecting reduced-motion preferences.
 * Uses `amount: "some"` so tall cards/sections always trigger reliably across viewports.
 */
export function ScrollReveal({
  children,
  className = "",
  delay = 0,
  direction = "up",
}: ScrollRevealProps) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  const initial =
    direction === "headline"
      ? { opacity: 0, y: 18, skewY: 1 }
      : direction === "scale"
      ? { opacity: 0, scale: 0.96, y: 12 }
      : direction === "left"
      ? { opacity: 0, x: -16 }
      : direction === "right"
      ? { opacity: 0, x: 16 }
      : { opacity: 0, y: 18 };

  const target =
    direction === "headline"
      ? { opacity: 1, y: 0, skewY: 0 }
      : direction === "scale"
      ? { opacity: 1, scale: 1, y: 0 }
      : direction === "left" || direction === "right"
      ? { opacity: 1, x: 0 }
      : { opacity: 1, y: 0 };

  return (
    <motion.div
      initial={initial}
      whileInView={target}
      viewport={{ once: true, amount: "some", margin: "0px 0px -24px 0px" }}
      transition={{
        duration: 0.4,
        delay,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * GPU-accelerated restrained parallax layer for decorative background accents.
 */
export function ParallaxAccent({
  children,
  offset = 24,
  className = "",
}: {
  children: React.ReactNode;
  offset?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], [-offset, offset]);

  return (
    <div ref={ref} className={className}>
      <motion.div style={shouldReduceMotion ? undefined : { y }}>
        {children}
      </motion.div>
    </div>
  );
}
