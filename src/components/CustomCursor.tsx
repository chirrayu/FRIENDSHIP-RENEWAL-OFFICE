"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";

export type CursorMode = "default" | "button" | "card" | "text" | "stamp" | "copy";

/**
 * Pixel-inspired FRO crimson dot + spring-trailing reticle cursor.
 * Automatically disabled on touch/coarse pointers and reduced-motion setups.
 * Uses pointer-events: none and preserves the native cursor as a fallback so
 * clicking and text selection are never obstructed.
 */
export function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [mode, setMode] = useState<CursorMode>("default");
  const [hintLabel, setHintLabel] = useState<string | null>(null);

  const mouseX = useMotionValue(-100);
  const mouseY = useMotionValue(-100);
  const lastClientRef = useRef<{ x: number; y: number } | null>(null);
  const modeRef = useRef<CursorMode>("default");
  const hintRef = useRef<string | null>(null);
  const visibleRef = useRef(false);

  const trailX = useSpring(mouseX, { stiffness: 360, damping: 28, mass: 0.42 });
  const trailY = useSpring(mouseY, { stiffness: 360, damping: 28, mass: 0.42 });

  useEffect(() => {
    if (typeof window === "undefined") return;

    const finePointer = window.matchMedia("(pointer: fine) and (hover: hover)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const syncCapabilities = () => {
      setEnabled(finePointer.matches && !reducedMotion.matches);
    };

    syncCapabilities();
    finePointer.addEventListener("change", syncCapabilities);
    reducedMotion.addEventListener("change", syncCapabilities);

    return () => {
      finePointer.removeEventListener("change", syncCapabilities);
      reducedMotion.removeEventListener("change", syncCapabilities);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const applyMode = (nextMode: CursorMode, nextHint: string | null) => {
      if (modeRef.current !== nextMode) {
        modeRef.current = nextMode;
        setMode(nextMode);
      }
      if (hintRef.current !== nextHint) {
        hintRef.current = nextHint;
        setHintLabel(nextHint);
      }
    };

    const detectTargetMode = (target: EventTarget | null) => {
      if (!(target instanceof Element)) {
        applyMode("default", null);
        return;
      }

      const customEl = target.closest<HTMLElement>("[data-cursor]");
      if (customEl) {
        const cursorType = customEl.dataset.cursor as CursorMode | undefined;
        const label = customEl.dataset.cursorLabel ?? null;
        if (cursorType) {
          applyMode(cursorType, label);
          return;
        }
      }

      if (target.closest("input, textarea, select, [contenteditable='true']")) {
        applyMode("text", null);
        return;
      }

      if (target.closest("button, a, [role='button'], label[for]")) {
        applyMode("button", null);
        return;
      }

      applyMode("default", null);
    };

    const handleMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== "mouse") return;
      lastClientRef.current = { x: e.clientX, y: e.clientY };
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
      if (!visibleRef.current) {
        visibleRef.current = true;
        setVisible(true);
      }
      detectTargetMode(e.target);
    };

    const handleScroll = () => {
      if (!visibleRef.current || !lastClientRef.current) return;
      const el = document.elementFromPoint(
        lastClientRef.current.x,
        lastClientRef.current.y
      );
      detectTargetMode(el);
    };

    const handleDown = () => setPressed(true);
    const handleUp = () => setPressed(false);
    const handleLeave = () => {
      visibleRef.current = false;
      setVisible(false);
    };

    window.addEventListener("pointermove", handleMove, { passive: true });
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("pointerdown", handleDown, { passive: true });
    window.addEventListener("pointerup", handleUp, { passive: true });
    document.documentElement.addEventListener("mouseleave", handleLeave);

    return () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("pointerdown", handleDown);
      window.removeEventListener("pointerup", handleUp);
      document.documentElement.removeEventListener("mouseleave", handleLeave);
    };
  }, [enabled, mouseX, mouseY]);

  if (!enabled || !visible) return null;

  const isButton = mode === "button";
  const isCard = mode === "card";
  const isText = mode === "text";
  const isStamp = mode === "stamp";
  const isCopy = mode === "copy";
  const showHintPill = isCard || isStamp || isCopy;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden"
    >
      {/* Trailing pixel reticle */}
      <motion.div
        style={{
          x: trailX,
          y: trailY,
          translateX: "-50%",
          translateY: "-50%",
        }}
        animate={{
          width: isCard
            ? 44
            : isStamp
            ? 40
            : isButton || isCopy
            ? 34
            : isText
            ? 6
            : 20,
          height: isCard
            ? 44
            : isStamp
            ? 40
            : isButton || isCopy
            ? 34
            : isText
            ? 22
            : 20,
          borderRadius:
            isButton || isCard || isStamp || isCopy ? "5px" : isText ? "2px" : "4px",
          scale: pressed ? 0.8 : 1,
          rotate: isStamp ? -8 : isButton ? 45 : 0,
        }}
        transition={{ type: "spring", stiffness: 420, damping: 28 }}
        className={`absolute left-0 top-0 border ${
          isCard
            ? "border-[#F04438] bg-[#F04438]/10 shadow-[0_0_16px_rgba(240,68,56,0.22)]"
            : isCopy
            ? "border-[#64C78B] bg-[#64C78B]/12"
            : isButton
            ? "border-[#F04438]/95 bg-[#F04438]/16"
            : isStamp
            ? "border-[#E5B85C] bg-[#E5B85C]/12"
            : isText
            ? "border-[#F04438]/60 bg-transparent"
            : "border-[#F04438]/55 bg-transparent"
        }`}
      >
        {/* Pixel corner notches on card hover */}
        {isCard && (
          <>
            <span className="absolute -left-0.5 -top-0.5 h-1.5 w-1.5 bg-[#F04438]" />
            <span className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 bg-[#F04438]" />
            <span className="absolute -bottom-0.5 -left-0.5 h-1.5 w-1.5 bg-[#F04438]" />
            <span className="absolute -bottom-0.5 -right-0.5 h-1.5 w-1.5 bg-[#F04438]" />
          </>
        )}
      </motion.div>

      {/* Crisp leading pixel dot */}
      <motion.div
        style={{
          x: mouseX,
          y: mouseY,
          translateX: "-50%",
          translateY: "-50%",
        }}
        animate={{
          scale: pressed ? 1.55 : isButton ? 0.65 : 1,
          opacity: isText ? 0.3 : 1,
          backgroundColor: isCopy ? "#64C78B" : "#F04438",
        }}
        transition={{ duration: 0.1 }}
        className="absolute left-0 top-0 h-2 w-2 rounded-[2px] shadow-[0_0_8px_rgba(240,68,56,0.75)]"
      />

      {/* Playful interaction label for cards, stamps, and copyable IDs */}
      {showHintPill && (
        <motion.span
          style={{
            x: trailX,
            y: trailY,
            translateX: "18px",
            translateY: "18px",
          }}
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          className={`absolute left-0 top-0 rounded border bg-[#101010]/95 px-1.5 py-0.5 font-mono text-[9px] tracking-[0.14em] uppercase shadow-lg ${
            isCopy
              ? "border-[#64C78B]/60 text-[#64C78B]"
              : isStamp
              ? "border-[#E5B85C]/60 text-[#E5B85C]"
              : "border-[#F04438]/55 text-[#E9E6DF]"
          }`}
        >
          {hintLabel || (isStamp ? "STAMP" : isCopy ? "COPY" : "INSPECT")}
        </motion.span>
      )}
    </div>
  );
}
