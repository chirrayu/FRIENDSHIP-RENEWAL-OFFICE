"use client";

import { useRef, useState } from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";

interface TiltCardProps {
  children: React.ReactNode;
  className?: string;
  cursorLabel?: string;
  maxTilt?: number;
  glare?: boolean;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}

/**
 * Tactile collectible card container with pointer-reactive 3D spring tilt,
 * specular reflection glare, border illumination, and mobile tap feedback.
 */
export function TiltCard({
  children,
  className = "",
  cursorLabel = "INSPECT",
  maxTilt = 5,
  glare = true,
  onMouseEnter,
  onMouseLeave,
}: TiltCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();
  const [hovered, setHovered] = useState(false);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const glareX = useMotionValue(50);
  const glareY = useMotionValue(50);

  const rotateX = useSpring(rawX, { stiffness: 260, damping: 22 });
  const rotateY = useSpring(rawY, { stiffness: 260, damping: 22 });

  const glareBg = useMotionTemplate`radial-gradient(260px circle at ${glareX}% ${glareY}%, rgba(240, 68, 56, 0.14), rgba(233, 230, 223, 0.05) 40%, transparent 72%)`;

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (shouldReduceMotion || e.pointerType !== "mouse" || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;

    rawY.set((px - 0.5) * maxTilt * 2);
    rawX.set((0.5 - py) * maxTilt * 2);
    glareX.set(px * 100);
    glareY.set(py * 100);
  }

  function handlePointerEnter() {
    setHovered(true);
    onMouseEnter?.();
  }

  function handlePointerLeave() {
    setHovered(false);
    rawX.set(0);
    rawY.set(0);
    glareX.set(50);
    glareY.set(50);
    onMouseLeave?.();
  }

  return (
    <div style={{ perspective: 950 }} className="relative">
      <motion.div
        ref={ref}
        data-cursor="card"
        data-cursor-label={cursorLabel}
        onPointerMove={handlePointerMove}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        style={
          shouldReduceMotion
            ? undefined
            : {
                rotateX,
                rotateY,
                transformStyle: "preserve-3d",
              }
        }
        whileHover={shouldReduceMotion ? undefined : { scale: 1.012 }}
        whileTap={{ scale: 0.99 }}
        transition={{ type: "spring", stiffness: 340, damping: 26 }}
        className={`relative transition-shadow duration-300 ${
          hovered
            ? "shadow-[0_18px_40px_rgba(0,0,0,0.65),0_0_24px_rgba(240,68,56,0.14)]"
            : "shadow-[0_8px_24px_rgba(0,0,0,0.4)]"
        } ${className}`}
      >
        {glare && !shouldReduceMotion && (
          <motion.div
            aria-hidden="true"
            style={{ background: glareBg }}
            animate={{ opacity: hovered ? 1 : 0 }}
            transition={{ duration: 0.2 }}
            className="pointer-events-none absolute inset-0 z-20 rounded-[inherit]"
          />
        )}
        {children}
      </motion.div>
    </div>
  );
}
