"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

interface InteractiveTooltipProps {
  children: React.ReactNode;
  explanation: string;
  code?: string;
  align?: "center" | "left" | "right";
  className?: string;
}

const ALIGN_CLASSES: Record<
  NonNullable<InteractiveTooltipProps["align"]>,
  string
> = {
  center: "left-1/2 -translate-x-1/2",
  left: "left-0",
  right: "right-0",
};

/**
 * Playful bureaucratic tooltip revealing absurd fine-print on hover, focus, or mobile tap.
 * Avoids viewport edge clipping via configurable alignment and dismisses on Escape / outside tap.
 */
export function InteractiveTooltip({
  children,
  explanation,
  code = "FINE PRINT",
  align = "center",
  className = "",
}: InteractiveTooltipProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLSpanElement>(null);
  const lastPointerTypeRef = useRef<string>("mouse");
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const handleOutsidePointer = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handleOutsidePointer);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handleOutsidePointer);
    };
  }, [open]);

  return (
    <span
      ref={rootRef}
      className={`relative inline-flex items-center ${className}`}
      onPointerEnter={(e) => {
        lastPointerTypeRef.current = e.pointerType;
        if (e.pointerType === "mouse") setOpen(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse") setOpen(false);
      }}
      onFocus={() => setOpen(true)}
      onBlur={(e) => {
        if (!rootRef.current?.contains(e.relatedTarget as Node | null)) {
          setOpen(false);
        }
      }}
      onClick={(e) => {
        if (lastPointerTypeRef.current !== "mouse") {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }
      }}
    >
      <span
        tabIndex={0}
        onPointerDown={(e) => {
          lastPointerTypeRef.current = e.pointerType;
        }}
        className="cursor-help rounded-xs underline decoration-dotted decoration-[#F04438]/60 underline-offset-4 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#F04438]"
      >
        {children}
      </span>

      <AnimatePresence>
        {open && (
          <motion.span
            role="tooltip"
            initial={
              shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 6, scale: 0.96 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.96 }
            }
            transition={{ duration: 0.16 }}
            className={`pointer-events-none absolute bottom-full z-50 mb-2 w-60 max-w-[calc(100vw-2rem)] rounded-lg border border-[#F04438]/50 bg-[#121012]/98 p-3 text-left shadow-2xl backdrop-blur-xs ${ALIGN_CLASSES[align]}`}
          >
            <span className="block font-mono text-[9px] tracking-[0.14em] text-[#F04438] uppercase">
              {code}
            </span>
            <span className="mt-1 block font-sans text-[11px] font-normal normal-case leading-snug tracking-normal text-[#E9E6DF]">
              {explanation}
            </span>
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}
