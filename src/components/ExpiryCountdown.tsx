"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { HoverScale } from "@/components/motion/HoverScale";

interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function getRemainingParts(deadline: number): CountdownParts {
  const diffMs = Math.max(0, deadline - Date.now());

  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return { days, hours, minutes, seconds };
}

function pad2(num: number): string {
  return String(num).padStart(2, "0");
}

/**
 * Live Friendship Expiry Clock with tactile hover lift & subtle tick pulse.
 */
export function ExpiryCountdown() {
  const shouldReduceMotion = useReducedMotion();
  const [parts, setParts] = useState<CountdownParts>({
    days: 7,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });

  useEffect(() => {
    const deadline = Date.now() + ONE_WEEK_MS;
    setParts(getRemainingParts(deadline));
    const id = setInterval(() => {
      setParts(getRemainingParts(deadline));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const cells = [
    { value: String(parts.days), label: "DAYS" },
    { value: pad2(parts.hours), label: "HOURS" },
    { value: pad2(parts.minutes), label: "MIN" },
    { value: pad2(parts.seconds), label: "SEC", pulse: true },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {cells.map((cell) => (
        <HoverScale key={cell.label} scale={1.03} lift={-3} cursorLabel="CLOCK">
          <div className="flex flex-col items-center justify-center rounded-xl border border-[#393834] bg-[#161315] px-5 py-5 text-center transition-colors hover:border-[#F04438]/60">
            <motion.span
              key={cell.pulse ? cell.value : undefined}
              initial={
                cell.pulse && !shouldReduceMotion
                  ? { opacity: 0.7, y: -2 }
                  : false
              }
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16 }}
              className={`font-mono text-3xl font-bold tracking-tight sm:text-4xl ${
                cell.pulse ? "text-[#F04438]" : "text-[#E9E6DF]"
              }`}
            >
              {cell.value}
            </motion.span>
            <span className="mt-1.5 font-mono text-[10px] tracking-[0.16em] text-[#A6A39D] uppercase">
              {cell.label}
            </span>
          </div>
        </HoverScale>
      ))}
    </div>
  );
}
