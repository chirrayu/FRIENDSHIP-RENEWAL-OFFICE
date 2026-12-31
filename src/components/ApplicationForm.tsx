"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { z } from "zod";
import { useFROExperience } from "@/components/ExperienceProvider";
import { AnimatedStamp } from "@/components/motion/AnimatedStamp";
import { InteractiveTooltip } from "@/components/motion/InteractiveTooltip";
import { MagneticButton } from "@/components/motion/MagneticButton";
import { TiltCard } from "@/components/motion/TiltCard";
import { addOneYear } from "@/lib/dates";
import {
  OFFICE_OWNER_FIRST_NAME,
  OFFICE_OWNER_NAME,
} from "@/lib/owner";
import { MEMBERSHIP_TIERS, TIER_CONFIGS, type MembershipTier } from "@/lib/tiers";
import type { RenewalEmailDelivery } from "@/lib/types";
import { renewalApplicationSchema } from "@/lib/validations";
import { ConfirmationDialog } from "./ConfirmationDialog";
import { FROMascot } from "./FROMascot";
import { MembershipCard } from "./MembershipCard";
import { MemeReaction } from "./MemeReaction";
import { LoadingState } from "./StateViews";

type FormValues = z.infer<typeof renewalApplicationSchema>;

interface SubmissionResponse {
  ok: boolean;
  message?: string;
  successPath?: string;
  applicationNumber?: string;
  emailDelivery?: RenewalEmailDelivery;
}

function FieldError({ message }: { message?: string }) {
  return (
    <AnimatePresence initial={false}>
      {message && (
        <motion.p
          initial={{ opacity: 0, y: -4, height: 0 }}
          animate={{ opacity: 1, y: 0, height: "auto" }}
          exit={{ opacity: 0, y: -4, height: 0 }}
          role="alert"
          className="mt-1.5 flex items-start gap-1.5 font-mono text-[11px] leading-snug text-[#F04438]"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{message}</span>
        </motion.p>
      )}
    </AnimatePresence>
  );
}

function FormSection({
  step,
  title,
  hint,
  children,
  delay = 0,
}: {
  step: string;
  title: string;
  hint?: string;
  children: React.ReactNode;
  delay?: number;
}) {
  const shouldReduceMotion = useReducedMotion();
  return (
    <motion.section
      initial={shouldReduceMotion ? undefined : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-xl border border-[#393834] bg-[#191919] p-5 transition-colors hover:border-[#F04438]/35 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#393834] pb-3">
        <h2 className="font-mono text-xs tracking-[0.12em] text-[#F04438] uppercase">
          {step} / {title}
        </h2>
        {hint && (
          <span className="font-mono text-[10px] text-[#A6A39D]">{hint}</span>
        )}
      </div>
      <div className="mt-4">{children}</div>
    </motion.section>
  );
}

const inputClass =
  "mt-2 w-full rounded-lg border border-[#393834] bg-[#101010] px-3.5 py-2.5 text-sm text-[#E9E6DF] placeholder:text-[#A6A39D]/45 transition-colors focus:border-[#F04438] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F04438]/35";

/**
 * Form FRO-02 — public, account-free renewal application for renewing a
 * friendship with Chirrayu Sharma (the only friend on file). Includes animated
 * sections, hover-expanding tier cards, a live membership card preview,
 * playful validation, honeypot spam trap, and a confirmation step.
 */
export function ApplicationForm() {
  const router = useRouter();
  const shouldReduceMotion = useReducedMotion();
  const { playSound } = useFROExperience();

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingValues, setPendingValues] = useState<FormValues | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [issuedAt] = useState(() => new Date().toISOString());
  const [shakeKey, setShakeKey] = useState(0);

  const loadedAtRef = useRef<number>(0);
  useEffect(() => {
    loadedAtRef.current = Date.now();
  }, []);

  const {
    register,
    control,
    handleSubmit,
    watch,
    trigger,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(renewalApplicationSchema),
    mode: "onTouched",
    defaultValues: {
      applicantName: "",
      applicantEmail: "",
      friendshipTier: "Certified Bestie",
      personalMessage: "",
      consentConfirmed: false,
      website: "",
    },
  });

  const watchedTier = watch("friendshipTier") || "Certified Bestie";
  const watchedApplicant = watch("applicantName") || "";
  const watchedMessage = watch("personalMessage") || "";
  const activeTier = TIER_CONFIGS[watchedTier as MembershipTier] ?? TIER_CONFIGS["Certified Bestie"];

  const previewYear = new Date(issuedAt).getUTCFullYear();
  const previewNumber = `FRO-${previewYear}-XXXXXX`;
  const previewValidUntil = addOneYear(issuedAt).toISOString();

  function onValid(values: FormValues) {
    setServerError(null);
    setPendingValues(values);
    setConfirmOpen(true);
  }

  function onInvalid() {
    playSound("reject");
    setShakeKey((k) => k + 1);
  }

  async function handleConfirmDispatch() {
    if (!pendingValues) return;
    setConfirmOpen(false);
    setIsProcessing(true);
    setServerError(null);

    try {
      const res = await fetch("/api/renewals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          applicantName: pendingValues.applicantName,
          applicantEmail: pendingValues.applicantEmail,
          friendshipTier: pendingValues.friendshipTier,
          personalMessage: pendingValues.personalMessage || "",
          consentConfirmed: pendingValues.consentConfirmed,
          website: pendingValues.website || "",
          formLoadedAt: loadedAtRef.current || Date.now(),
        }),
      });

      const data = (await res.json().catch(() => null)) as SubmissionResponse | null;

      if (!res.ok || !data?.ok || !data.successPath) {
        playSound("reject");
        setIsProcessing(false);
        setServerError(
          data?.message ??
            "The filing cabinet jammed on our end. Your paperwork is still in the form — try again in a moment."
        );
        return;
      }

      playSound("success");
      router.push(data.successPath);
    } catch {
      playSound("reject");
      setIsProcessing(false);
      setServerError(
        "The Bureau's fax line is down (network error). Your answers are safe below — try filing again."
      );
    }
  }

  return (
    <>
      <div className="grid gap-6 lg:grid-cols-12">
        {/* ---------------- FORM COLUMN ---------------- */}
        <div className="lg:col-span-7">
          <div className={isProcessing ? "hidden" : "block"}>
            <motion.form
              key={shakeKey}
              onSubmit={handleSubmit(onValid, onInvalid)}
              noValidate
              animate={
                shakeKey > 0 && !shouldReduceMotion
                  ? { x: [0, -6, 6, -4, 4, 0] }
                  : undefined
              }
              transition={{ duration: 0.32 }}
              className="space-y-5"
            >
              {/* Honeypot: hidden from humans, irresistible to bots */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden opacity-0"
              >
                <label htmlFor="website">Website (leave this empty)</label>
                <input
                  id="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  {...register("website")}
                />
              </div>

              {/* 01 — Applicant */}
              <FormSection
                step="01"
                title="APPLICANT DETAILS"
                hint="FORM FRO-02 · PUBLIC FILING"
                delay={0}
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="applicantName"
                      className="block font-mono text-xs tracking-wide text-[#E9E6DF]"
                    >
                      Applicant&apos;s full name
                    </label>
                    <input
                      id="applicantName"
                      type="text"
                      autoComplete="name"
                      placeholder="Alex Menace"
                      aria-invalid={Boolean(errors.applicantName)}
                      aria-describedby="applicantName-error"
                      {...register("applicantName")}
                      className={inputClass}
                    />
                    <div id="applicantName-error">
                      <FieldError message={errors.applicantName?.message} />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="applicantEmail"
                      className="block font-mono text-xs tracking-wide text-[#E9E6DF]"
                    >
                      Applicant&apos;s email address
                    </label>
                    <input
                      id="applicantEmail"
                      type="email"
                      autoComplete="email"
                      inputMode="email"
                      placeholder="alex@example.com"
                      aria-invalid={Boolean(errors.applicantEmail)}
                      aria-describedby="applicantEmail-error"
                      {...register("applicantEmail")}
                      className={inputClass}
                    />
                    <div id="applicantEmail-error">
                      <FieldError message={errors.applicantEmail?.message} />
                    </div>
                  </div>
                </div>
                <p className="mt-3 flex items-start gap-2 font-mono text-[10px] leading-relaxed text-[#A6A39D]">
                  <Mail className="mt-0.5 h-3 w-3 shrink-0 text-[#F04438]" aria-hidden="true" />
                  Your official certificate is emailed here. No account is created and no password is ever requested.
                </p>
              </FormSection>

              {/* 02 — The only friend on file: Chirrayu Sharma */}
              <FormSection
                step="02"
                title="THE OTHER PARTY"
                hint="FIXED BY THE OFFICE"
                delay={0.05}
              >
                <div className="flex flex-col gap-4 rounded-xl border border-[#F04438]/30 bg-[#171214] p-4 transition-colors hover:border-[#F04438]/60 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-3">
                    <div className="shrink-0 rounded-lg border border-[#393834] bg-[#101010] p-2">
                      <FROMascot
                        size="xs"
                        mood="renew"
                        animated={false}
                        interactive={false}
                      />
                    </div>
                    <div>
                      <p className="font-mono text-[10px] tracking-[0.12em] text-[#64C78B] uppercase">
                        Friend being renewed · only one on file
                      </p>
                      <p className="mt-1 text-xl font-bold tracking-tight text-[#E9E6DF]">
                        {OFFICE_OWNER_NAME}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#A6A39D]">
                        This office handles renewals with{" "}
                        <strong className="text-[#E9E6DF]">
                          {OFFICE_OWNER_NAME}
                        </strong>{" "}
                        and nobody else. You cannot nominate anyone else; the
                        paperwork has boundaries.
                      </p>
                    </div>
                  </div>
                  <AnimatedStamp
                    label="ONLY FRIEND"
                    tone="warning"
                    tilt="right"
                    size="sm"
                    interactive={false}
                    className="shrink-0 self-start sm:ml-auto sm:self-center"
                  />
                </div>

                <div className="mt-4 flex items-start gap-3 rounded-lg border border-[#E5B85C]/30 bg-[#1B1610] p-3">
                  <MemeReaction meme="hmm_doge" size="xs" animated={false} />
                  <p className="text-xs leading-relaxed text-[#A6A39D]">
                    This filing is an{" "}
                    <strong className="text-[#E5B85C]">
                      invitation to {OFFICE_OWNER_FIRST_NAME}
                    </strong>
                    , never proof that {OFFICE_OWNER_FIRST_NAME} accepted.
                    Mutual renewal only counts once {OFFICE_OWNER_FIRST_NAME}{" "}
                    explicitly tells you yes.
                  </p>
                </div>
              </FormSection>

              {/* 03 — Tier selection */}
              <FormSection
                step="03"
                title="FRIENDSHIP TIER"
                hint="SELECT ONE LEVEL OF NONSENSE"
                delay={0.1}
              >
                <Controller
                  control={control}
                  name="friendshipTier"
                  render={({ field }) => (
                    <div
                      role="radiogroup"
                      aria-label="Friendship tier"
                      className="grid gap-3 sm:grid-cols-2"
                    >
                      {MEMBERSHIP_TIERS.map((tierKey) => {
                        const tier = TIER_CONFIGS[tierKey];
                        const selected = field.value === tierKey;
                        return (
                          <motion.button
                            key={tierKey}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            data-cursor="card"
                            data-cursor-label={tier.code}
                            onClick={() => {
                              field.onChange(tierKey);
                              playSound("click");
                              void trigger("friendshipTier");
                            }}
                            whileHover={
                              shouldReduceMotion ? undefined : { scale: 1.035, y: -4 }
                            }
                            whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
                            animate={
                              selected && !shouldReduceMotion
                                ? { scale: 1.02 }
                                : { scale: 1 }
                            }
                            transition={{ type: "spring", stiffness: 380, damping: 24 }}
                            style={
                              selected
                                ? {
                                    borderColor: tier.accentHex,
                                    boxShadow: `0 0 0 1px ${tier.accentHex}, 0 14px 34px -16px ${tier.accentHex}`,
                                  }
                                : undefined
                            }
                            className={`relative overflow-hidden rounded-xl border p-4 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F04438] ${
                              selected
                                ? "bg-[#1D1517]"
                                : "border-[#393834] bg-[#141414] hover:border-[#F04438]/50"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span
                                className="font-mono text-[10px] tracking-[0.12em] uppercase"
                                style={{ color: selected ? tier.accentHex : "#A6A39D" }}
                              >
                                {tier.code} · {tier.badgeText}
                              </span>
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#393834] bg-[#101010]">
                                {tier.asset === "crown_cat" ? (
                                  <FROMascot
                                    size="xs"
                                    animated={false}
                                    interactive={false}
                                  />
                                ) : (
                                  <MemeReaction
                                    meme={tier.asset}
                                    size="xs"
                                    animated={false}
                                  />
                                )}
                              </div>
                            </div>

                            <h3 className="mt-3 text-base font-bold tracking-tight text-[#E9E6DF]">
                              {tier.id}
                            </h3>
                            <p className="mt-1 text-xs leading-relaxed text-[#A6A39D]">
                              {tier.tagline}
                            </p>

                            <AnimatePresence>
                              {selected && (
                                <motion.span
                                  initial={{ opacity: 0, scale: 0.6, y: 4 }}
                                  animate={{ opacity: 1, scale: 1, y: 0 }}
                                  exit={{ opacity: 0, scale: 0.6 }}
                                  className="mt-3 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-[0.12em] uppercase"
                                  style={{
                                    color: tier.accentHex,
                                    borderColor: `${tier.accentHex}66`,
                                    backgroundColor: `${tier.accentHex}1A`,
                                  }}
                                >
                                  <Check className="h-3 w-3" aria-hidden="true" />
                                  Selected
                                </motion.span>
                              )}
                            </AnimatePresence>

                            {selected && !shouldReduceMotion && (
                              <motion.span
                                key={`sheen-${tierKey}`}
                                aria-hidden="true"
                                initial={{ x: "-120%" }}
                                animate={{ x: "160%" }}
                                transition={{ duration: 0.7, ease: "easeInOut" }}
                                className="pointer-events-none absolute inset-y-0 left-0 w-1/3 skew-x-[-18deg] bg-white/[0.06]"
                              />
                            )}
                          </motion.button>
                        );
                      })}
                    </div>
                  )}
                />
                <FieldError message={errors.friendshipTier?.message} />
              </FormSection>

              {/* 04 — Personal message */}
              <FormSection
                step="04"
                title="PERSONAL MESSAGE"
                hint="OPTIONAL · MAX 500 CHARS"
                delay={0.15}
              >
                <label htmlFor="personalMessage" className="sr-only">
                  Personal message (optional)
                </label>
                <textarea
                  id="personalMessage"
                  rows={3}
                  maxLength={500}
                  placeholder="Another year of bad decisions? Check yes."
                  aria-invalid={Boolean(errors.personalMessage)}
                  aria-describedby="personalMessage-error"
                  {...register("personalMessage")}
                  className={`${inputClass} resize-y`}
                />
                <div className="mt-1.5 flex items-center justify-between gap-3">
                  <div id="personalMessage-error">
                    <FieldError message={errors.personalMessage?.message} />
                  </div>
                  <span className="ml-auto shrink-0 font-mono text-[10px] text-[#A6A39D]">
                    {watchedMessage.length}/500
                  </span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-[#A6A39D]">
                  Appears on your certificate and in the invitation to{" "}
                  {OFFICE_OWNER_FIRST_NAME}. Keep it printable.
                </p>
              </FormSection>

              {/* 05 — Consent */}
              <FormSection step="05" title="OFFICIAL CONSENT" hint="NON-NEGOTIABLE" delay={0.2}>
                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition-colors ${
                    errors.consentConfirmed
                      ? "border-[#F04438]/60 bg-[#F04438]/[0.06]"
                      : "border-[#393834] bg-[#141414] hover:border-[#F04438]/45"
                  }`}
                >
                  <input
                    id="consentConfirmed"
                    type="checkbox"
                    aria-invalid={Boolean(errors.consentConfirmed)}
                    aria-describedby="consent-error"
                    {...register("consentConfirmed")}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-[#393834] accent-[#F04438]"
                  />
                  <span className="text-xs leading-relaxed text-[#E9E6DF]">
                    I confirm the information above is accurate, I consent to
                    remaining emotionally available for memes for the next annual
                    cycle, and I understand this certificate records{" "}
                    <strong>my filing only</strong> — it does not mean{" "}
                    {OFFICE_OWNER_NAME} has accepted anything.
                  </span>
                </label>
                <div id="consent-error">
                  <FieldError message={errors.consentConfirmed?.message} />
                </div>
              </FormSection>

              {/* Server error */}
              <AnimatePresence>
                {serverError && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    role="alert"
                    className="flex items-start gap-3 rounded-xl border border-[#F04438]/45 bg-[#F04438]/10 p-4"
                  >
                    <MemeReaction meme="confused_cat" size="xs" animated />
                    <div>
                      <p className="font-mono text-[10px] tracking-[0.12em] text-[#F04438] uppercase">
                        FILING INTERRUPTED
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#E9E6DF]">
                        {serverError}
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Submit */}
              <motion.div
                initial={shouldReduceMotion ? undefined : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.24, duration: 0.35 }}
                className="rounded-xl border border-[#F04438]/35 bg-[#171214] p-4 sm:p-5"
              >
                <MagneticButton
                  type="submit"
                  variant="renewal"
                  sound="stamp"
                  wrapperClassName="w-full"
                  className="fro-renewal-cta w-full px-5 py-4 text-[13px] sm:text-sm"
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>OFFICIALLY RENEW THIS NONSENSE</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </MagneticButton>
                <p className="mt-3 text-center font-mono text-[10px] leading-relaxed text-[#A6A39D]">
                  Public filing · No account · No password · Certificate emailed
                  to you · Renewal needs {OFFICE_OWNER_FIRST_NAME}&apos;s
                  explicit yes
                </p>
              </motion.div>
            </motion.form>
          </div>

          {isProcessing && (
            <div className="py-6">
              <LoadingState
                title="STAMPING THE PAPERWORK..."
                subtitle="Filing Form FRO-02, assigning a membership number & dispatching your official certificate."
                footnote="very official. much nonsense."
                meme="laptop_cat"
                codeLabel="APPLICATION RECEIVED / BUREAU PROCESSING"
              />
            </div>
          )}
        </div>

        {/* ---------------- LIVE PREVIEW COLUMN ---------------- */}
        <div className="space-y-5 lg:col-span-5">
          <div className="lg:sticky lg:top-24">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-[10px] tracking-[0.14em] text-[#F04438] uppercase">
                LIVE MEMBERSHIP CARD PREVIEW
              </p>
              <AnimatedStamp label="DRAFT" tone="warning" tilt="right" size="sm" />
            </div>

            <motion.div
              key={watchedTier}
              initial={shouldReduceMotion ? undefined : { opacity: 0.7, scale: 0.985 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: "spring", stiffness: 320, damping: 24 }}
            >
              <MembershipCard
                membershipNumber={previewNumber}
                tier={watchedTier}
                status="active"
                issueDate={issuedAt}
                expiryDate={previewValidUntil}
                memberOneName={
                  watchedApplicant.trim()
                    ? watchedApplicant.trim().toUpperCase()
                    : "YOUR NAME HERE"
                }
                memberTwoName={OFFICE_OWNER_NAME.toUpperCase()}
              />
            </motion.div>
            <p className="mt-3 text-center font-mono text-[10px] leading-relaxed text-[#A6A39D]">
              Preview only — your real membership number is minted the moment you
              file. Hover, tilt, and poke the barcode; it is that kind of office.
            </p>

            <TiltCard
              cursorLabel="MARGINALIA"
              maxTilt={3}
              className="mt-5 overflow-hidden rounded-xl border border-[#F04438]/25 bg-[#171214] p-5"
            >
              <div className="fro-grid-bg relative flex items-center justify-between gap-4 rounded-xl border border-[#393834] p-4">
                <div>
                  <p className="font-mono text-[10px] tracking-[0.14em] text-[#F04438] uppercase">
                    TIER {activeTier.code.replace("TIER-", "")} · {activeTier.badgeText}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#E9E6DF]">
                    {activeTier.id}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#A6A39D]">
                    {activeTier.description}
                  </p>
                  <div className="mt-3">
                    <InteractiveTooltip
                      align="left"
                      code={activeTier.code}
                      explanation={activeTier.legalNote}
                    >
                      <span className="font-mono text-[10px] tracking-[0.1em] text-[#E5B85C] uppercase">
                        READ THE FINE PRINT
                      </span>
                    </InteractiveTooltip>
                  </div>
                </div>
                <div className="hidden shrink-0 sm:block">
                  {activeTier.asset === "crown_cat" ? (
                    <FROMascot size="sm" mood="membership" interactive={false} />
                  ) : (
                    <MemeReaction meme={activeTier.asset} size="sm" animated />
                  )}
                </div>
              </div>

              <div className="mt-4 flex items-start gap-3 rounded-lg border border-[#393834] bg-[#101010] p-3.5">
                <MemeReaction meme="doge" size="xs" animated={false} />
                <div>
                  <p className="font-mono text-[10px] tracking-[0.12em] text-[#64C78B] uppercase">
                    <ShieldCheck className="mr-1 inline h-3 w-3" aria-hidden="true" />
                    WHAT HAPPENS WHEN YOU FILE
                  </p>
                  <ol className="mt-1 space-y-1 text-xs leading-relaxed text-[#A6A39D]">
                    <li>1. Your application is stored privately in our registry.</li>
                    <li>2. An APPROVED certificate is emailed to you (or clearly flagged if email delivery is in development mode).</li>
                    <li>
                      3. Your filing is an invitation to {OFFICE_OWNER_FIRST_NAME}{" "}
                      only — never a claim that {OFFICE_OWNER_FIRST_NAME}{" "}
                      accepted. Mutual renewal needs an explicit yes.
                    </li>
                  </ol>
                </div>
              </div>
            </TiltCard>
          </div>
        </div>
      </div>

      <ConfirmationDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirmDispatch}
        meme="hmm_doge"
        codeLabel="FINAL FILING CHECK · FORM FRO-02"
        title="Officially renew this nonsense?"
        description={`You are filing a 1-year "${pendingValues?.friendshipTier}" renewal with ${OFFICE_OWNER_NAME}. Your certificate goes to ${pendingValues?.applicantEmail}. This filing is only an invitation — mutual renewal still requires ${OFFICE_OWNER_FIRST_NAME}'s explicit consent.`}
        confirmLabel="STAMP & FILE IT"
      />
    </>
  );
}
