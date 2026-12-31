"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Crown } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { FRO_ASSETS } from "@/lib/assets";
import { OFFICE_OWNER_LINE } from "@/lib/owner";
import { useFROExperience } from "./ExperienceProvider";

interface FROLogoProps {
  href?: string;
  compact?: boolean;
  className?: string;
}

/**
 * Official Friendship Renewal Office emblem and wordmark with playful seal reactions
 * and a persistent cross-route poke counter.
 */
export function FROLogo({
  href = "/",
  compact = false,
  className = "",
}: FROLogoProps) {
  const [peekCat, setPeekCat] = useState(false);
  const shouldReduceMotion = useReducedMotion();
  const { playSound, registerLogoPoke } = useFROExperience();

  function handleLogoInteraction() {
    playSound("click");
    const count = registerLogoPoke();
    if (count % 2 === 1) {
      setPeekCat(true);
      setTimeout(() => setPeekCat(false), 1200);
    }
  }

  const inner = (
    <span className={`relative inline-flex items-center gap-3 group ${className}`}>
      <motion.span
        whileHover={
          shouldReduceMotion ? undefined : { rotate: [-6, 8, -4, 0], scale: 1.08 }
        }
        whileTap={shouldReduceMotion ? undefined : { scale: 0.9 }}
        transition={{ duration: 0.35 }}
        className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#F04438]/40 bg-[#F04438]/15 text-[#F04438] transition-colors group-hover:border-[#F04438] group-hover:bg-[#F04438]/25"
      >
        <Crown className="h-4 w-4 stroke-[2.2]" aria-hidden="true" />
        <AnimatePresence>
          {peekCat && !shouldReduceMotion && (
            <motion.span
              aria-hidden="true"
              initial={{ opacity: 0, y: 4, scale: 0.5 }}
              animate={{ opacity: 1, y: -14, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.6 }}
              transition={{ type: "spring", stiffness: 420, damping: 20 }}
              className="pointer-events-none absolute -right-2 -top-2 h-6 w-6"
            >
              <Image
                src={FRO_ASSETS.crown_cat.src}
                alt=""
                fill
                sizes="24px"
                className="object-contain"
              />
            </motion.span>
          )}
        </AnimatePresence>
      </motion.span>
      <span className="flex flex-col leading-none">
        <span className="font-mono text-xs font-medium tracking-[0.12em] text-[#E9E6DF] uppercase transition-colors group-hover:text-white sm:text-[13px]">
          FRIENDSHIP RENEWAL OFFICE™
        </span>
        {!compact && (
          <span className="mt-1 font-mono text-[10px] tracking-[0.14em] text-[#A6A39D] uppercase">
            {OFFICE_OWNER_LINE}
          </span>
        )}
      </span>
    </span>
  );

  if (!href) {
    return (
      <button
        type="button"
        onClick={handleLogoInteraction}
        className="cursor-pointer rounded-md bg-transparent p-0 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F04438]"
      >
        {inner}
      </button>
    );
  }

  return (
    <Link
      href={href}
      onClick={handleLogoInteraction}
      className="rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F04438]"
    >
      {inner}
    </Link>
  );
}
