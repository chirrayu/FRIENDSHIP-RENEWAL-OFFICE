"use client";

import { useEffect } from "react";
import confetti from "canvas-confetti";

/**
 * Triggers a restrained crimson-and-cream celebration burst on renewal approval.
 * Automatically skipped when the user prefers reduced motion.
 */
export function ConfettiBurst() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (reduced) return;

    confetti({
      particleCount: 70,
      spread: 75,
      origin: { y: 0.55 },
      colors: ["#F04438", "#E9E6DF", "#64C78B", "#E5B85C"],
    });
  }, []);

  return null;
}
