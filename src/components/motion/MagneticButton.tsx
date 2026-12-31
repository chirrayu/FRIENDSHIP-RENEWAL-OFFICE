"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";
import { useFROExperience } from "@/components/ExperienceProvider";
import { FRO_ASSETS } from "@/lib/assets";
import type { SoundEffect } from "@/lib/sound";

export type ButtonPersonality =
  | "primary"
  | "renewal"
  | "accept"
  | "reject"
  | "ghost";

interface BaseProps {
  children: React.ReactNode;
  variant?: ButtonPersonality;
  className?: string;
  wrapperClassName?: string;
  sound?: SoundEffect;
  magneticStrength?: number;
  loading?: boolean;
  loadingLabel?: string;
  "aria-label"?: string;
}

type MagneticButtonProps = BaseProps &
  (
    | {
        href: string;
        onClick?: () => void;
        type?: never;
        disabled?: never;
      }
    | {
        href?: undefined;
        onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
        type?: "button" | "submit" | "reset";
        disabled?: boolean;
      }
  );

const VARIANT_CLASSES: Record<ButtonPersonality, string> = {
  primary:
    "bg-[#C92535] text-white hover:bg-[#F04438] hover:shadow-[0_10px_24px_rgba(240,68,56,0.3)]",
  renewal:
    "bg-[#C92535] text-white hover:bg-[#F04438] hover:shadow-[0_12px_28px_rgba(240,68,56,0.38)]",
  accept:
    "bg-[#C92535] text-white hover:bg-[#2F9E62] hover:shadow-[0_12px_28px_rgba(100,199,139,0.32)]",
  reject:
    "border border-[#393834] bg-[#191919] text-[#E9E6DF] hover:border-[#F04438]/75 hover:text-[#F04438]",
  ghost:
    "border border-[#393834] bg-[#191919] text-[#E9E6DF] hover:border-[#F04438]/65 hover:bg-[#222222]",
};

/**
 * Tiny animated laptop-cat indicator rendered inside buttons during async/loading states.
 */
export function LoadingButtonMascot({ label }: { label: string }) {
  const shouldReduceMotion = useReducedMotion();
  const asset = FRO_ASSETS.laptop_cat;

  return (
    <span className="inline-flex items-center gap-2">
      <motion.span
        animate={
          shouldReduceMotion
            ? undefined
            : { y: [0, -2.5, 0], rotate: [-4, 4, -4] }
        }
        transition={{ duration: 0.75, repeat: Infinity, ease: "easeInOut" }}
        className="relative inline-block h-4 w-4 shrink-0"
      >
        <Image
          src={asset.src}
          alt=""
          fill
          sizes="16px"
          className="object-contain"
        />
      </motion.span>
      <span>{label}</span>
    </span>
  );
}

/**
 * Playful personality-driven button / link with subtle magnetic tracking (capped at ±5px),
 * spring lift, press squish, variant-specific hover microinteractions, and loading mascot support.
 */
export function MagneticButton({
  children,
  variant = "primary",
  className = "",
  wrapperClassName = "",
  sound = "click",
  magneticStrength = 5,
  loading = false,
  loadingLabel = "FILING...",
  href,
  onClick,
  type = "button",
  disabled = false,
  "aria-label": ariaLabel,
}: MagneticButtonProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [stampFlash, setStampFlash] = useState(0);
  const shouldReduceMotion = useReducedMotion();
  const { playSound } = useFROExperience();

  const isDisabled = disabled || loading;

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 320, damping: 22 });
  const y = useSpring(rawY, { stiffness: 320, damping: 22 });

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (
      shouldReduceMotion ||
      isDisabled ||
      e.pointerType !== "mouse" ||
      !ref.current
    ) {
      return;
    }
    const rect = ref.current.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    const dy = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
    rawX.set(Math.max(-1, Math.min(1, dx)) * magneticStrength);
    rawY.set(Math.max(-1, Math.min(1, dy)) * magneticStrength);
  }

  function handlePointerLeave() {
    rawX.set(0);
    rawY.set(0);
  }

  const hoverAnim = shouldReduceMotion
    ? undefined
    : variant === "renewal"
    ? {
        y: -2,
        scale: 1.025,
        rotate: [0, -1.5, 1.5, -0.7, 0],
        transition: { duration: 0.35 },
      }
    : variant === "accept"
    ? {
        y: -2,
        scale: 1.03,
        transition: { type: "spring" as const, stiffness: 420, damping: 20 },
      }
    : variant === "reject"
    ? {
        x: [0, -3.5, 3.5, -2, 0],
        scale: 1.01,
        transition: { duration: 0.32 },
      }
    : {
        y: -2,
        scale: 1.02,
      };

  const baseClass = `relative overflow-hidden inline-flex items-center justify-center gap-2 rounded-lg font-mono text-xs font-semibold tracking-[0.14em] uppercase transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F04438] disabled:pointer-events-none disabled:opacity-60 ${VARIANT_CLASSES[variant]} ${className}`;

  const content = (
    <>
      {stampFlash > 0 && !shouldReduceMotion && variant === "renewal" && (
        <motion.span
          key={`flash-${stampFlash}`}
          aria-hidden="true"
          initial={{ opacity: 0.55, scale: 0.6 }}
          animate={{ opacity: 0, scale: 1.8 }}
          transition={{ duration: 0.35 }}
          className="pointer-events-none absolute inset-0 rounded-lg border-2 border-white/70"
        />
      )}
      {loading ? <LoadingButtonMascot label={loadingLabel} /> : children}
    </>
  );

  return (
    <motion.div
      ref={ref}
      style={shouldReduceMotion ? undefined : { x, y }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      whileHover={isDisabled ? undefined : hoverAnim}
      whileTap={isDisabled || shouldReduceMotion ? undefined : { scale: 0.96 }}
      transition={{ type: "spring", stiffness: 420, damping: 24 }}
      className={`inline-flex ${wrapperClassName}`}
    >
      {href !== undefined ? (
        <Link
          href={href}
          aria-label={ariaLabel}
          data-cursor="button"
          onClick={() => {
            playSound(sound);
            if (variant === "renewal") setStampFlash((c) => c + 1);
            onClick?.();
          }}
          className={baseClass}
        >
          {content}
        </Link>
      ) : (
        <button
          type={type}
          disabled={isDisabled}
          aria-label={ariaLabel}
          data-cursor="button"
          onClick={(e) => {
            playSound(sound);
            if (variant === "renewal") setStampFlash((c) => c + 1);
            onClick?.(e);
          }}
          className={baseClass}
        >
          {content}
        </button>
      )}
    </motion.div>
  );
}
