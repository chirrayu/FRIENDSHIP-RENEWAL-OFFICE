"use client";

import { useEffect, useState } from "react";
import { HelpCircle, Share2 } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useFROExperience } from "@/components/ExperienceProvider";
import { AnimatedStamp } from "@/components/motion/AnimatedStamp";
import { CopyAction } from "@/components/motion/CopyAction";
import { MagneticButton } from "@/components/motion/MagneticButton";
import { MascotReaction } from "@/components/motion/MascotReaction";
import { TiltCard } from "@/components/motion/TiltCard";
import { getTierConfig, type MembershipTier } from "@/lib/tiers";
import { FROMascot } from "./FROMascot";
import { DownloadCardPdfButton } from "./DownloadCardPdfButton";
import { MemeReaction } from "./MemeReaction";
import { StatusBadge } from "./StatusBadge";

interface MembershipCardProps {
  membershipNumber: string;
  tier: MembershipTier | string;
  status: "active" | "pending" | "expired" | "revoked";
  issueDate: string;
  expiryDate: string;
  memberOneName: string;
  memberTwoName?: string;
  verifyUrl?: string;
  animateStamp?: boolean;
  isSpecimen?: boolean;
}

function formatShortDate(dateValue: string): string {
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return dateValue;
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/**
 * Tactile collectible Friendship License card with 3D pointer tilt, specular glare,
 * sunglasses panda hover reaction, copyable Membership ID & verify link,
 * scannable barcode Easter egg, and restampable official seal.
 */
export function MembershipCard({
  membershipNumber,
  tier,
  status,
  issueDate,
  expiryDate,
  memberOneName,
  memberTwoName,
  verifyUrl,
  animateStamp = false,
  isSpecimen = false,
}: MembershipCardProps) {
  const [infoOpen, setInfoOpen] = useState(false);
  const [cardHovered, setCardHovered] = useState(false);
  const [hoverCount, setHoverCount] = useState(0);
  const [barcodeScanned, setBarcodeScanned] = useState(false);

  const shouldReduceMotion = useReducedMotion();
  const { playSound } = useFROExperience();
  const tierConfig = getTierConfig(tier);

  useEffect(() => {
    if (!infoOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setInfoOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [infoOpen]);

  const stampConfig =
    status === "active"
      ? { label: "APPROVED", tone: "red" as const }
      : status === "expired"
      ? { label: "EXPIRED", tone: "warning" as const }
      : status === "revoked"
      ? { label: "REVOKED", tone: "muted" as const }
      : { label: "PENDING", tone: "warning" as const };

  const isSurpriseHover = status !== "expired" && hoverCount > 0 && hoverCount % 4 === 0;
  const reactionMeme =
    status === "expired"
      ? "screaming_cat"
      : isSurpriseHover
      ? "flower_cat"
      : "sunglasses_panda";
  const reactionMessage =
    status === "expired"
      ? "EXPIRED?! RENEW IMMEDIATELY."
      : isSurpriseHover
      ? "Bonus audit: still iconic."
      : "Cool status certified.";

  function handleBarcodeScan() {
    playSound("copy");
    setBarcodeScanned(true);
    setTimeout(() => setBarcodeScanned(false), 2000);
  }

  return (
    <>
      <TiltCard
        cursorLabel="LICENSE"
        onMouseEnter={() => {
          setCardHovered(true);
          setHoverCount((c) => c + 1);
        }}
        onMouseLeave={() => setCardHovered(false)}
        className={`overflow-hidden rounded-xl border ${tierConfig.borderClass} bg-[#171214] p-5 transition-colors duration-200 hover:border-[#F04438]/65 sm:p-6`}
      >
        <div className="pointer-events-none absolute inset-0 fro-grid-bg opacity-60" />

        <MascotReaction
          visible={cardHovered}
          meme={reactionMeme}
          message={reactionMessage}
          position="top-right"
        />

        <article className="relative z-10">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[10px] tracking-[0.14em] text-[#A6A39D] uppercase">
              {isSpecimen ? "SPECIMEN / FRIENDSHIP LICENSE" : "FRIENDSHIP LICENSE"}
            </span>
            <span
              className={`rounded border px-2 py-0.5 font-mono text-[10px] tracking-[0.12em] uppercase ${tierConfig.badgeClass}`}
            >
              {tierConfig.code} · {tierConfig.badgeText}
            </span>
          </div>

          <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-lg border border-[#393834] bg-[#101010] p-2 transition-transform duration-200 group-hover:scale-105">
              {tierConfig.asset === "crown_cat" ? (
                <FROMascot size="sm" mood="membership" interactive={false} />
              ) : (
                <MemeReaction meme={tierConfig.asset} size="sm" animated={false} />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="fro-headline text-2xl text-[#E9E6DF] sm:text-3xl">
                {tierConfig.id}
              </h3>

              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <CopyAction
                  value={membershipNumber}
                  labelPrefix="ID:"
                  variant="id"
                />
              </div>

              <p className="mt-1 text-xs text-[#A6A39D]">
                Holders:{" "}
                <span className="font-medium text-[#E9E6DF]">
                  {memberOneName}
                  {memberTwoName ? ` & ${memberTwoName}` : ""}
                </span>
              </p>
              <p className="mt-1 font-mono text-[11px] text-[#A6A39D]">
                Issued {formatShortDate(issueDate)} ·{" "}
                {status === "pending"
                  ? "Awaiting mutual renewal"
                  : `Valid until ${formatShortDate(expiryDate)}`}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-2.5">
                <StatusBadge status={status} />
                {verifyUrl && (
                  <CopyAction
                    value={verifyUrl}
                    variant="button"
                    displayText="SHARE VERIFY LINK"
                  />
                )}
                {!isSpecimen && (
                  <DownloadCardPdfButton
                    card={{
                      membershipNumber,
                      tier: tierConfig.id,
                      statusLabel: status,
                      stampLabel: stampConfig.label,
                      stampTone: stampConfig.tone,
                      issueDate,
                      expiryDate,
                      memberOneName,
                      memberTwoName,
                      verifyUrl,
                      assetKey: tierConfig.asset,
                      isSpecimen,
                    }}
                  />
                )}
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-t border-[#393834]/70 pt-4">
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={handleBarcodeScan}
                title="Scan compliance barcode"
                className="group relative flex flex-col items-start bg-transparent p-0 text-left focus:outline-none focus-visible:ring-1 focus-visible:ring-[#F04438] rounded"
              >
                <span className="relative block overflow-hidden">
                  <span
                    className="fro-barcode block h-5 w-44 opacity-85 transition-opacity group-hover:opacity-100 sm:w-56"
                    aria-hidden="true"
                  />
                  {barcodeScanned && !shouldReduceMotion && (
                    <motion.span
                      aria-hidden="true"
                      initial={{ x: "-10%" }}
                      animate={{ x: "110%" }}
                      transition={{ duration: 0.45, ease: "easeInOut" }}
                      className="pointer-events-none absolute inset-y-0 left-0 w-3 bg-[#F04438]/85 blur-[2px]"
                    />
                  )}
                </span>
                {barcodeScanned && (
                  <span className="mt-1 font-mono text-[9px] tracking-[0.12em] text-[#64C78B] uppercase">
                    BARCODE SCANNED: 100% CERTIFIED NONSENSE
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  playSound("click");
                  setInfoOpen(true);
                }}
                className="inline-flex items-center gap-1.5 text-left font-mono text-[11px] text-[#A6A39D] transition-colors hover:text-[#E9E6DF]"
              >
                <HelpCircle className="h-3.5 w-3.5 text-[#F04438]" />
                <span>What counts as a {tierConfig.id.toLowerCase()}?</span>
              </button>
            </div>

            <AnimatedStamp
              label={stampConfig.label}
              tone={stampConfig.tone}
              tilt="left"
              animateSlam={animateStamp}
            />
          </div>
        </article>
      </TiltCard>

      <AnimatePresence>
        {infoOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setInfoOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-labelledby="tier-modal-heading"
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
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] tracking-[0.14em] text-[#F04438] uppercase">
                  ⓘ {tierConfig.id}
                </span>
                <span className="font-mono text-[10px] text-[#A6A39D]">
                  {tierConfig.code}
                </span>
              </div>
              <h4
                id="tier-modal-heading"
                className="mt-3 text-base font-semibold leading-snug text-[#E9E6DF]"
              >
                {tierConfig.tagline}
              </h4>
              <p className="mt-2 text-sm leading-relaxed text-[#A6A39D]">
                {tierConfig.description}
              </p>
              <div className="mt-4 flex items-center gap-3 rounded-lg border border-[#393834] bg-[#191919] p-3">
                <MemeReaction meme="hmm_doge" size="xs" animated={false} />
                <p className="font-mono text-[11px] text-[#A6A39D]">
                  {tierConfig.legalNote}
                </p>
              </div>
              <div className="mt-5">
                <MagneticButton
                  variant="accept"
                  sound="stamp"
                  wrapperClassName="w-full"
                  className="w-full px-4 py-2.5"
                  onClick={() => setInfoOpen(false)}
                >
                  LEGALLY UNDERSTOOD ✓
                </MagneticButton>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export { Share2 };
