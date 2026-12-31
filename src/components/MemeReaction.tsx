"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { FRO_ASSETS, type MemeKey } from "@/lib/assets";

export type MemeSize = "xs" | "sm" | "md" | "lg";

interface MemeReactionProps {
  meme: MemeKey;
  size?: MemeSize;
  caption?: string;
  showDefaultCaption?: boolean;
  priority?: boolean;
  animated?: boolean;
  className?: string;
  imgClassName?: string;
}

const MEME_SIZE_CLASSES: Record<MemeSize, string> = {
  xs: "h-10 w-10",
  sm: "h-16 w-16",
  md: "h-24 w-24 sm:h-28 sm:w-28",
  lg: "h-36 w-36 sm:h-44 sm:w-44",
};

const MEME_SIZES_ATTR: Record<MemeSize, string> = {
  xs: "40px",
  sm: "64px",
  md: "112px",
  lg: "176px",
};

/**
 * Contextual meme reaction renderer backed by `/public/memes` assets.
 * Preserves aspect ratio with object-contain, adds subtle spring hover/tap motion,
 * and respects reduced motion.
 */
export function MemeReaction({
  meme,
  size = "md",
  caption,
  showDefaultCaption = false,
  priority = false,
  animated = true,
  className = "",
  imgClassName = "",
}: MemeReactionProps) {
  const asset = FRO_ASSETS[meme];
  const shouldReduceMotion = useReducedMotion();
  const resolvedCaption = caption ?? (showDefaultCaption ? asset.caption : undefined);

  const inner = (
    <figure className={`inline-flex flex-col items-center ${className}`}>
      <div className={`relative shrink-0 ${MEME_SIZE_CLASSES[size]}`}>
        <Image
          src={asset.src}
          alt={asset.alt}
          fill
          sizes={MEME_SIZES_ATTR[size]}
          priority={priority}
          className={`object-contain drop-shadow-[0_10px_20px_rgba(0,0,0,0.6)] select-none ${imgClassName}`}
        />
      </div>
      {resolvedCaption && (
        <figcaption className="mt-2 max-w-[200px] text-center font-mono text-[11px] italic text-[#A6A39D]">
          {resolvedCaption}
        </figcaption>
      )}
    </figure>
  );

  if (!animated || shouldReduceMotion) {
    return inner;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.07, rotate: -2 }}
      whileTap={{ scale: 0.94 }}
      transition={{ type: "spring", stiffness: 360, damping: 22 }}
      className="inline-flex"
    >
      {inner}
    </motion.div>
  );
}
