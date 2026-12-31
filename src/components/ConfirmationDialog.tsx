"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { MagneticButton } from "@/components/motion/MagneticButton";
import type { MemeKey } from "@/lib/assets";
import { MemeReaction } from "./MemeReaction";

interface ConfirmationDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "primary";
  meme?: MemeKey;
  busy?: boolean;
  codeLabel?: string;
}

/**
 * Accessible confirmation modal with spring entrance/exit, keyboard escape support,
 * and contextual meme reaction.
 */
export function ConfirmationDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "CONFIRM ACTION",
  cancelLabel = "CANCEL",
  tone = "primary",
  meme = "hmm_doge",
  busy = false,
  codeLabel = "CONFIRMATION REQUIRED",
}: ConfirmationDialogProps) {
  const confirmBtnRef = useRef<HTMLButtonElement>(null);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    confirmBtnRef.current?.focus();
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, busy, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={() => {
            if (!busy) onClose();
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="fro-confirm-title"
        >
          <motion.div
            initial={
              shouldReduceMotion ? undefined : { opacity: 0, scale: 0.94, y: 12 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              shouldReduceMotion
                ? undefined
                : { opacity: 0, scale: 0.95, y: 6, transition: { duration: 0.13 } }
            }
            transition={{ type: "spring", stiffness: 360, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-xl border border-[#F04438]/35 bg-[#151214] p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <span className="font-mono text-[11px] tracking-[0.14em] text-[#F04438] uppercase">
                {codeLabel}
              </span>
              <button
                type="button"
                onClick={onClose}
                disabled={busy}
                aria-label="Close modal"
                className="rounded-md border border-[#393834] p-1 text-[#A6A39D] transition-colors hover:border-[#E9E6DF]/40 hover:text-[#E9E6DF] disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex items-center gap-4">
              <MemeReaction meme={meme} size="sm" animated />
              <div>
                <h2
                  id="fro-confirm-title"
                  className="text-lg font-bold tracking-tight text-[#E9E6DF] uppercase"
                >
                  {title}
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-[#A6A39D]">
                  {description}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={onClose}
                disabled={busy}
                className="rounded-lg border border-[#393834] bg-[#191919] px-4 py-2.5 font-mono text-xs font-medium tracking-[0.1em] text-[#E9E6DF] uppercase transition-colors hover:border-[#A6A39D] active:scale-95 disabled:opacity-50"
              >
                {cancelLabel}
              </button>

              <MagneticButton
                type="button"
                variant={tone === "danger" ? "reject" : "accept"}
                sound={tone === "danger" ? "click" : "stamp"}
                loading={busy}
                loadingLabel="PROCESSING..."
                onClick={onConfirm}
                className={`px-5 py-2.5 ${
                  tone === "danger"
                    ? "!border-[#F04438] !bg-[#C92535] !text-white hover:!bg-[#F04438]"
                    : ""
                }`}
              >
                <span>{confirmLabel}</span>
              </MagneticButton>
            </div>

            <button
              ref={confirmBtnRef}
              type="button"
              tabIndex={-1}
              aria-hidden="true"
              className="sr-only"
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
