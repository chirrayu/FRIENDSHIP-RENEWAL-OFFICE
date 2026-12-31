"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";
import { FRO_ASSETS } from "@/lib/assets";
import { useFROExperience } from "./ExperienceProvider";

export type MascotSize = "xs" | "sm" | "md" | "lg" | "hero";
export type MascotMood =
  | "default"
  | "office"
  | "membership"
  | "renew"
  | "summons"
  | "success"
  | "rejected"
  | "verify"
  | "friends"
  | "history"
  | "notifications"
  | "settings"
  | "auth";

interface FROMascotProps {
  size?: MascotSize;
  mood?: MascotMood;
  caption?: string;
  priority?: boolean;
  animated?: boolean;
  interactive?: boolean;
  autoPeek?: boolean;
  className?: string;
  imgClassName?: string;
}

const SIZE_CLASSES: Record<MascotSize, string> = {
  xs: "h-10 w-10",
  sm: "h-16 w-16",
  md: "h-24 w-24 sm:h-28 sm:w-28",
  lg: "h-36 w-36 sm:h-44 sm:w-44",
  hero: "h-52 w-52 sm:h-64 sm:w-64 lg:h-72 lg:w-72",
};

const SIZE_ATTRS: Record<MascotSize, string> = {
  xs: "40px",
  sm: "64px",
  md: "112px",
  lg: "176px",
  hero: "(max-width: 640px) 208px, 288px",
};

const MOOD_QUIPS: Record<MascotMood, { tag: string; quips: string[] }> = {
  default: {
    tag: "ON DUTY",
    quips: [
      "No paperwork, no reels.",
      "Certified nonsense inspector.",
      "Sunglasses stay on indoors.",
    ],
  },
  office: {
    tag: "WATCHING",
    quips: [
      "Renew now or face awkward silence.",
      "Legally binding? Absolutely not.",
      "Watching your group chat closely.",
      "Tap me for an official audit.",
    ],
  },
  membership: {
    tag: "INSPECTING",
    quips: [
      "Checking bestie compliance...",
      "Barcode verified. Chaos approved.",
      "Valid for 2am memes only.",
    ],
  },
  renew: {
    tag: "NOTARY",
    quips: [
      "Read the fine print carefully.",
      "Snacks count as soft diplomacy.",
      "Leaving on read is logged.",
    ],
  },
  summons: {
    tag: "JUDGING",
    quips: [
      "You have been summoned, menace.",
      "Choose wisely. Doge is watching.",
      "Seven days on the clock.",
    ],
  },
  success: {
    tag: "APPROVED",
    quips: [
      "Case closed. Still chaotic.",
      "Besties for another fiscal year.",
      "Stamp slammed with extreme prejudice.",
    ],
  },
  rejected: {
    tag: "SOMBER",
    quips: [
      "Oof. Group chat is dead silent.",
      "We recommend emergency boba.",
      "Drama successfully filed.",
    ],
  },
  verify: {
    tag: "AUTHENTICATOR",
    quips: [
      "Running fake-bestie radar...",
      "Public record, zero snitching.",
      "Barcode checks out. Mostly.",
    ],
  },
  friends: {
    tag: "ROSTER",
    quips: [
      "Keep your friends close and renewed.",
      "Duplicate pairs? Denied.",
      "Quality control for besties.",
    ],
  },
  history: {
    tag: "ARCHIVIST",
    quips: [
      "The Bureau forgets nothing.",
      "Receipts archived indefinitely.",
      "Audit trail: mildly chaotic.",
    ],
  },
  notifications: {
    tag: "DISPATCH",
    quips: [
      "Ding dong, interpersonal drama.",
      "Unanswered pings hurt morale.",
      "Inbox cleared? Respect.",
    ],
  },
  settings: {
    tag: "PREFERENCES",
    quips: [
      "Sound effects start muted. You're welcome.",
      "Choose a cool menace handle.",
      "Bureau prefers tidy paperwork.",
    ],
  },
  auth: {
    tag: "GATEKEEPER",
    quips: [
      "Papers, please.",
      "Identity check in progress.",
      "No bots. Only menaces.",
    ],
  },
};

/**
 * Interactive Primary Mascot (Crowned Sunglasses Cat).
 * Features:
 * - Idle gentle float + occasional blink/bounce micro-pulse
 * - Subtle nearby cursor tracking within 340px (zero React re-renders via MotionValues)
 * - Page-contextual mood badge + speech bubble quips on hover, tap, or optional peek
 * - Full prefers-reduced-motion compliance and automatic cleanup
 */
export function FROMascot({
  size = "md",
  mood = "default",
  caption,
  priority = false,
  animated = true,
  interactive,
  autoPeek = false,
  className = "",
  imgClassName = "",
}: FROMascotProps) {
  const asset = FRO_ASSETS.crown_cat;
  const shouldReduceMotion = useReducedMotion();
  const { playSound, registerMascotPoke } = useFROExperience();

  const isInteractive =
    interactive ?? (size === "md" || size === "lg" || size === "hero");

  const containerRef = useRef<HTMLDivElement>(null);
  const boopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const peekTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [hovered, setHovered] = useState(false);
  const [peeking, setPeeking] = useState(false);
  const [quipIndex, setQuipIndex] = useState(0);
  const [booped, setBooped] = useState(false);
  const [occasionalBounce, setOccasionalBounce] = useState(false);

  useEffect(() => {
    return () => {
      if (boopTimerRef.current) clearTimeout(boopTimerRef.current);
      if (peekTimerRef.current) clearTimeout(peekTimerRef.current);
    };
  }, []);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const rawRotate = useMotionValue(0);

  const trackX = useSpring(rawX, { stiffness: 190, damping: 20 });
  const trackY = useSpring(rawY, { stiffness: 190, damping: 20 });
  const trackRotate = useSpring(rawRotate, { stiffness: 190, damping: 20 });

  const moodMeta = MOOD_QUIPS[mood];
  const activeQuip = moodMeta.quips[quipIndex % moodMeta.quips.length];

  // Subtle nearby cursor tracking when pointer is within proximity radius
  useEffect(() => {
    if (!isInteractive || shouldReduceMotion || typeof window === "undefined") {
      return;
    }
    const finePointer = window.matchMedia("(pointer: fine) and (hover: hover)");
    if (!finePointer.matches) return;

    const MAX_RADIUS = 340;

    const handleNearbyMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== "mouse") return;
      const el = containerRef.current;
      if (!el) return;

      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy);

      if (dist > MAX_RADIUS) {
        rawX.set(0);
        rawY.set(0);
        rawRotate.set(0);
        return;
      }

      const falloff = 1 - dist / MAX_RADIUS;
      const nx = Math.max(-1, Math.min(1, dx / (rect.width * 0.85)));
      const ny = Math.max(-1, Math.min(1, dy / (rect.height * 0.85)));

      rawX.set(nx * 7 * (0.45 + 0.55 * falloff));
      rawY.set(ny * 5 * (0.45 + 0.55 * falloff));
      rawRotate.set(nx * 4.5 * (0.45 + 0.55 * falloff));
    };

    const handleWindowLeave = () => {
      rawX.set(0);
      rawY.set(0);
      rawRotate.set(0);
    };

    window.addEventListener("pointermove", handleNearbyMove, { passive: true });
    document.documentElement.addEventListener("mouseleave", handleWindowLeave);

    return () => {
      window.removeEventListener("pointermove", handleNearbyMove);
      document.documentElement.removeEventListener(
        "mouseleave",
        handleWindowLeave
      );
    };
  }, [isInteractive, shouldReduceMotion, rawX, rawY, rawRotate]);

  // Occasional playful bounce / blink rhythm (lightweight interval)
  useEffect(() => {
    if (!isInteractive || !animated || shouldReduceMotion) return;

    let resetTimer: ReturnType<typeof setTimeout> | null = null;
    const interval = setInterval(() => {
      setOccasionalBounce(true);
      resetTimer = setTimeout(() => setOccasionalBounce(false), 520);
    }, 6800);

    return () => {
      clearInterval(interval);
      if (resetTimer) clearTimeout(resetTimer);
    };
  }, [isInteractive, animated, shouldReduceMotion]);

  // Optional short speech bubble peek on hero/featured placements
  useEffect(() => {
    if (!autoPeek || !isInteractive) return;
    const showTimer = setTimeout(() => setPeeking(true), 1100);
    const hideTimer = setTimeout(() => setPeeking(false), 4500);
    return () => {
      clearTimeout(showTimer);
      clearTimeout(hideTimer);
    };
  }, [autoPeek, isInteractive]);

  function handlePointerLeave() {
    setHovered(false);
  }

  function handleBoop() {
    if (!isInteractive) return;
    playSound("click");
    registerMascotPoke();
    setQuipIndex((i) => (i + 1) % moodMeta.quips.length);
    setPeeking(true);
    setBooped(true);
    if (boopTimerRef.current) clearTimeout(boopTimerRef.current);
    if (peekTimerRef.current) clearTimeout(peekTimerRef.current);
    boopTimerRef.current = setTimeout(() => setBooped(false), 320);
    peekTimerRef.current = setTimeout(() => setPeeking(false), 2600);
  }

  const showBubble = isInteractive && (hovered || peeking);

  const imageBlock = (
    <motion.div
      animate={
        animated && !shouldReduceMotion && isInteractive
          ? { y: [0, -5, 0] }
          : undefined
      }
      transition={{
        duration: 4.2,
        repeat: Infinity,
        ease: "easeInOut",
      }}
      className={`relative shrink-0 ${SIZE_CLASSES[size]}`}
    >
      <motion.div
        animate={
          booped && !shouldReduceMotion
            ? { scale: [1, 1.13, 0.93, 1], rotate: [0, -6, 4, 0] }
            : occasionalBounce && !shouldReduceMotion
            ? { scaleY: [1, 0.92, 1.04, 1], scaleX: [1, 1.05, 0.98, 1] }
            : undefined
        }
        transition={{ duration: 0.38, ease: "easeOut" }}
        className="relative h-full w-full"
      >
        <Image
          src={asset.src}
          alt={asset.alt}
          fill
          sizes={SIZE_ATTRS[size]}
          priority={priority}
          className={`object-contain drop-shadow-[0_12px_24px_rgba(0,0,0,0.65)] select-none ${imgClassName}`}
        />
      </motion.div>
    </motion.div>
  );

  return (
    <div
      ref={containerRef}
      onPointerEnter={(e) => {
        if (isInteractive && e.pointerType === "mouse") setHovered(true);
      }}
      onPointerLeave={handlePointerLeave}
      onClick={handleBoop}
      onKeyDown={(e) => {
        if (!isInteractive) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleBoop();
        }
      }}
      role={isInteractive ? "button" : undefined}
      tabIndex={isInteractive ? 0 : undefined}
      aria-label={isInteractive ? "Interact with Commissioner Cat mascot" : undefined}
      data-cursor={isInteractive ? "card" : undefined}
      data-cursor-label={isInteractive ? "BOOP" : undefined}
      className={`relative inline-flex flex-col items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F04438] rounded-xl ${
        isInteractive ? "cursor-pointer" : ""
      } ${className}`}
    >
      <AnimatePresence>
        {showBubble && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.92 }}
            transition={{ duration: 0.16 }}
            className="pointer-events-none absolute -top-13 z-30 max-w-[230px] rounded-lg border border-[#F04438]/60 bg-[#101010]/95 px-3 py-1.5 text-center shadow-2xl"
          >
            <span className="block font-mono text-[8px] tracking-[0.14em] text-[#F04438] uppercase">
              {moodMeta.tag}
            </span>
            <motion.span
              key={`${mood}-${quipIndex}`}
              initial={{ opacity: 0, y: 3 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.14 }}
              className="block font-mono text-[10px] leading-snug text-[#E9E6DF]"
            >
              {activeQuip}
            </motion.span>
          </motion.div>
        )}
      </AnimatePresence>

      {shouldReduceMotion || !animated ? (
        imageBlock
      ) : (
        <motion.div
          style={
            isInteractive ? { x: trackX, y: trackY, rotate: trackRotate } : undefined
          }
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          whileHover={isInteractive ? { scale: 1.05 } : undefined}
          whileTap={isInteractive ? { scale: 0.94 } : undefined}
          transition={{ duration: 0.22 }}
          className="inline-flex"
        >
          {imageBlock}
        </motion.div>
      )}

      {caption && (
        <span className="mt-2 text-center font-mono text-[11px] italic tracking-wide text-[#A6A39D]">
          {caption}
        </span>
      )}
    </div>
  );
}
