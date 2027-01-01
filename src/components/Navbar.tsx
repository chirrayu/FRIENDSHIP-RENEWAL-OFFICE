"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { InteractiveTooltip } from "@/components/motion/InteractiveTooltip";
import { OFFICE_OWNER_FIRST_NAME } from "@/lib/owner";
import { useFROExperience } from "./ExperienceProvider";
import { FROLogo } from "./FROLogo";
import { StatusBadge } from "./StatusBadge";

interface NavbarProps {
  activeSection?: "office" | "renew" | "verify" | "tree";
}

const NAV_LINKS = [
  { key: "office", href: "/", label: "01 / THE OFFICE" },
  { key: "renew", href: "/renew", label: "02 / RENEW" },
  { key: "verify", href: "/verify", label: "03 / VERIFY" },
  { key: "tree", href: "/tree", label: "04 / TREE" },
] as const;

/**
 * Public top navigation. No accounts, no login, no dashboard: just the Office,
 * the renewal form, and the privacy-safe public registry.
 */
export function Navbar({ activeSection = "office" }: NavbarProps) {
  const shouldReduceMotion = useReducedMotion();
  const { playSound } = useFROExperience();

  return (
    <header className="sticky top-0 z-40 border-b border-[#393834]/80 bg-[#101010]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <FROLogo href="/" />

        <nav
          aria-label="Primary navigation"
          className="hidden shrink-0 items-center gap-6 font-mono text-xs tracking-[0.12em] whitespace-nowrap uppercase lg:flex"
        >
          {NAV_LINKS.map((item) => {
            const active = activeSection === item.key;
            return (
              <Link
                key={item.key}
                href={item.href}
                onClick={() => playSound("click")}
                className={`group relative shrink-0 py-1 transition-colors ${
                  active
                    ? "text-[#F04438]"
                    : "text-[#A6A39D] hover:text-[#E9E6DF]"
                }`}
              >
                <span>{item.label}</span>
                {active ? (
                  <motion.span
                    layoutId={shouldReduceMotion ? undefined : "fro-nav-underline"}
                    className="absolute bottom-0 left-0 right-0 h-[2px] rounded-full bg-[#F04438]"
                  />
                ) : (
                  <span className="absolute bottom-0 left-0 h-[2px] w-0 rounded-full bg-[#F04438]/75 transition-all duration-200 group-hover:w-full" />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5 sm:gap-3">
          <div className="hidden xl:inline-flex">
            <InteractiveTooltip
              align="right"
              code="TELEMETRY"
              explanation={`Status remains questionable until ${OFFICE_OWNER_FIRST_NAME} replies to the memes you sent at 2:14 AM. No account required to file paperwork.`}
            >
              <StatusBadge status="questionable" />
            </InteractiveTooltip>
          </div>

          <motion.div
            whileHover={shouldReduceMotion ? undefined : { y: -1, scale: 1.03 }}
            whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
          >
            <Link
              href="/renew"
              onClick={() => playSound("click")}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-[#F04438]/40 bg-[#191919] px-3.5 py-2 font-mono text-[11px] font-medium tracking-[0.12em] text-[#E9E6DF] uppercase transition-colors hover:border-[#F04438] hover:bg-[#F04438]/15"
            >
              <span>START RENEWAL</span>
              <span aria-hidden="true" className="text-[#F04438]">
                ↗
              </span>
            </Link>
          </motion.div>
        </div>
      </div>

      {/* Compact public navigation for small screens */}
      <nav
        aria-label="Mobile navigation"
        className="flex items-center justify-center gap-4 border-t border-[#393834]/60 px-4 py-2 font-mono text-[10px] tracking-[0.12em] whitespace-nowrap uppercase sm:gap-6 lg:hidden"
      >
        {NAV_LINKS.map((item) => {
          const active = activeSection === item.key;
          return (
            <Link
              key={item.key}
              href={item.href}
              onClick={() => playSound("click")}
              className={`shrink-0 py-1 transition-colors ${
                active
                  ? "text-[#F04438]"
                  : "text-[#A6A39D] hover:text-[#E9E6DF]"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
