"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import Image from "next/image";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import confetti from "canvas-confetti";
import { FRO_ASSETS, type VisualAssetKey } from "@/lib/assets";
import {
  isSoundEnabledStored,
  playFROSounds,
  setSoundEnabledStored,
  type SoundEffect,
} from "@/lib/sound";
import { CustomCursor } from "./CustomCursor";
import { ScrollProgressBar } from "./ScrollProgressBar";

interface EasterEggPayload {
  message: string;
  asset: VisualAssetKey;
  code: string;
}

interface ExperienceContextValue {
  soundEnabled: boolean;
  toggleSound: (next?: boolean) => void;
  playSound: (effect: SoundEffect) => void;
  triggerEasterEgg: (
    message?: string,
    options?: { asset?: VisualAssetKey; code?: string; celebrate?: boolean }
  ) => void;
  registerLogoPoke: () => number;
  registerStampPoke: () => number;
  registerMascotPoke: () => number;
}

const ExperienceContext = createContext<ExperienceContextValue>({
  soundEnabled: false,
  toggleSound: () => {},
  playSound: () => {},
  triggerEasterEgg: () => {},
  registerLogoPoke: () => 0,
  registerStampPoke: () => 0,
  registerMascotPoke: () => 0,
});

export function useFROExperience() {
  return useContext(ExperienceContext);
}

const KONAMI_SEQUENCE = [
  "ArrowUp",
  "ArrowUp",
  "ArrowDown",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowLeft",
  "ArrowRight",
  "b",
  "a",
];

const SURPRISE_QUOTES: Array<{ message: string; asset: VisualAssetKey }> = [
  {
    message: "SUPREME BESTIE CLEARANCE UNLOCKED. DO NOT ABUSE THIS POWER.",
    asset: "crown_cat",
  },
  {
    message: "AUDITING YOUR 2AM REELS HISTORY... RESULTS: TERMINAL.",
    asset: "laptop_cat",
  },
  {
    message: "THE COMMISSIONER HAS APPROVED YOUR CHAOS LICENSE.",
    asset: "sunglasses_panda",
  },
  {
    message: "SECRET PROTOCOL FRO-420: HYDRATE AND TEXT YOUR BESTIE.",
    asset: "flower_cat",
  },
];

const LOGO_POKE_QUOTES = [
  "Stop poking the official seal.",
  "Commissioner approves your curiosity.",
  "Still not a real government.",
  "Secret audit complete: certified menace.",
];

export function ExperienceProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [easterToast, setEasterToast] = useState<EasterEggPayload | null>(null);

  const logoPokeRef = useRef(0);
  const stampPokeRef = useRef(0);
  const mascotPokeRef = useRef(0);

  useEffect(() => {
    setSoundEnabled(isSoundEnabledStored());
  }, []);

  const triggerEasterEgg = useCallback(
    (
      customMessage?: string,
      options?: { asset?: VisualAssetKey; code?: string; celebrate?: boolean }
    ) => {
      const randomEntry =
        SURPRISE_QUOTES[Math.floor(Math.random() * SURPRISE_QUOTES.length)];
      setEasterToast({
        message: customMessage ?? randomEntry.message,
        asset: options?.asset ?? randomEntry.asset,
        code: options?.code ?? "CLASSIFIED DISPATCH",
      });
      playFROSounds("stamp");

      if (
        options?.celebrate &&
        typeof window !== "undefined" &&
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        confetti({
          particleCount: 45,
          spread: 65,
          origin: { y: 0.72 },
          colors: ["#F04438", "#E9E6DF", "#64C78B", "#E5B85C"],
        });
      }
    },
    []
  );

  useEffect(() => {
    if (!easterToast) return;
    const t = setTimeout(() => setEasterToast(null), 4000);
    return () => clearTimeout(t);
  }, [easterToast]);

  const registerLogoPoke = useCallback(() => {
    logoPokeRef.current += 1;
    const count = logoPokeRef.current;
    if (count % 3 === 0) {
      const msg = LOGO_POKE_QUOTES[(count / 3 - 1) % LOGO_POKE_QUOTES.length];
      triggerEasterEgg(msg, {
        asset: count % 6 === 0 ? "sunglasses_panda" : "crown_cat",
        code: "SEAL INTEGRITY CHECK",
      });
    }
    return count;
  }, [triggerEasterEgg]);

  const registerStampPoke = useCallback(() => {
    stampPokeRef.current += 1;
    const count = stampPokeRef.current;
    if (count === 5 || (count > 5 && count % 7 === 0)) {
      triggerEasterEgg(
        "INK PAD DEPLETED. STOP ENTHUSIASTICALLY STAMPING EVERYTHING.",
        {
          asset: "angry_cat",
          code: "SUPPLY SHORTAGE",
        }
      );
    }
    return count;
  }, [triggerEasterEgg]);

  const registerMascotPoke = useCallback(() => {
    mascotPokeRef.current += 1;
    const count = mascotPokeRef.current;
    if (count === 5 || (count > 5 && count % 8 === 0)) {
      triggerEasterEgg(
        "OVERTIME ALERT: THE COMMISSIONER DEMANDS TREATS AND ZERO PAPERWORK.",
        {
          asset: "thumbs_up_cat",
          code: "MASCOT UNION NOTICE",
          celebrate: true,
        }
      );
    }
    return count;
  }, [triggerEasterEgg]);

  // Optional Konami-code Easter egg (non-intrusive; skips form controls)
  useEffect(() => {
    let buffer: string[] = [];
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      buffer = [...buffer, key].slice(-KONAMI_SEQUENCE.length);
      if (
        buffer.length === KONAMI_SEQUENCE.length &&
        buffer.every((val, idx) => val === KONAMI_SEQUENCE[idx])
      ) {
        triggerEasterEgg(
          "CLASSIFIED KONAMI OVERRIDE: LIFETIME BESTIE IMMUNITY GRANTED.",
          {
            asset: "crown_cat",
            code: "OVERRIDE ACCEPTED",
            celebrate: true,
          }
        );
        buffer = [];
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [triggerEasterEgg]);

  const toggleSound = useCallback((next?: boolean) => {
    setSoundEnabled((prev) => {
      const value = typeof next === "boolean" ? next : !prev;
      setSoundEnabledStored(value);
      if (value) {
        playFROSounds("notification", true);
      }
      return value;
    });
  }, []);

  const playSound = useCallback(
    (effect: SoundEffect) => {
      if (!soundEnabled) return;
      playFROSounds(effect);
    },
    [soundEnabled]
  );

  return (
    <MotionConfig reducedMotion="user">
      <ExperienceContext.Provider
        value={{
          soundEnabled,
          toggleSound,
          playSound,
          triggerEasterEgg,
          registerLogoPoke,
          registerStampPoke,
          registerMascotPoke,
        }}
      >
        <ScrollProgressBar />
        <CustomCursor />
        {children}

        <AnimatePresence>
          {easterToast && (
            <motion.aside
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, y: 24, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.95 }}
              transition={{ type: "spring", stiffness: 360, damping: 26 }}
              className="pointer-events-none fixed bottom-20 right-4 z-50 flex max-w-xs items-center gap-3 rounded-xl border border-[#F04438]/60 bg-[#151214]/95 p-3.5 shadow-2xl backdrop-blur-xs lg:bottom-6"
            >
              <div className="relative h-11 w-11 shrink-0">
                <Image
                  src={FRO_ASSETS[easterToast.asset].src}
                  alt={FRO_ASSETS[easterToast.asset].alt}
                  fill
                  sizes="44px"
                  className="object-contain"
                />
              </div>
              <div className="min-w-0">
                <p className="font-mono text-[9px] tracking-[0.14em] text-[#F04438] uppercase">
                  {easterToast.code}
                </p>
                <p className="mt-0.5 text-xs font-medium leading-snug text-[#E9E6DF]">
                  {easterToast.message}
                </p>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>
      </ExperienceContext.Provider>
    </MotionConfig>
  );
}
