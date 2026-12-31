"use client";

import { AnimatePresence, motion } from "framer-motion";
import { MemeReaction } from "@/components/MemeReaction";
import type { MemeKey } from "@/lib/assets";

interface MascotReactionProps {
  visible: boolean;
  meme?: MemeKey;
  message: string;
  position?: "top-right" | "bottom-right" | "top-left";
}

const POS_CLASSES: Record<NonNullable<MascotReactionProps["position"]>, string> = {
  "top-right": "right-3 top-3",
  "bottom-right": "right-3 bottom-3",
  "top-left": "left-3 top-3",
};

/**
 * Floating meme reaction badge shown on hover/surprise triggers without layout shift.
 */
export function MascotReaction({
  visible,
  meme = "sunglasses_panda",
  message,
  position = "top-right",
}: MascotReactionProps) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, scale: 0.8, y: 6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.85, y: 4 }}
          transition={{ type: "spring", stiffness: 380, damping: 24 }}
          className={`pointer-events-none absolute z-30 flex items-center gap-2 rounded-lg border border-[#F04438]/50 bg-[#101010]/95 px-2.5 py-1.5 shadow-xl ${POS_CLASSES[position]}`}
        >
          <MemeReaction meme={meme} size="xs" animated={false} />
          <span className="font-mono text-[10px] text-[#E9E6DF]">
            {message}
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
