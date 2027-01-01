import Link from "next/link";
import { ArrowRight, ArrowUpRight, ShieldCheck, TreePine } from "lucide-react";
import { ExpiryCountdown } from "@/components/ExpiryCountdown";
import { Footer } from "@/components/Footer";
import { FROMascot } from "@/components/FROMascot";
import { MemeReaction } from "@/components/MemeReaction";
import { MembershipCard } from "@/components/MembershipCard";
import { Navbar } from "@/components/Navbar";
import { AnimatedStamp } from "@/components/motion/AnimatedStamp";
import { HoverScale } from "@/components/motion/HoverScale";
import { InteractiveTooltip } from "@/components/motion/InteractiveTooltip";
import { MagneticButton } from "@/components/motion/MagneticButton";
import { ParallaxAccent, ScrollReveal } from "@/components/motion/ScrollReveal";
import { TiltCard } from "@/components/motion/TiltCard";
import {
  OFFICE_OWNER_FIRST_NAME,
  OFFICE_OWNER_LINE,
  OFFICE_OWNER_NAME,
} from "@/lib/owner";
import { MEMBERSHIP_TIERS, TIER_CONFIGS } from "@/lib/tiers";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#101010] text-[#E9E6DF]">
      <Navbar activeSection="office" />

      <main className="relative flex-1 overflow-x-clip">
        {/* Public Notice Banner */}
        <section className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
          <ScrollReveal direction="up">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#F04438]/30 bg-[#1B1215] px-4 py-2.5 font-mono text-[10px] tracking-[0.14em] uppercase transition-colors hover:border-[#F04438]/60 sm:text-[11px]">
              <span className="inline-flex items-center gap-2 text-[#F04438]">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#F04438]" />
                <span>▲ PUBLIC NOTICE / RENEWAL SEASON IS OPEN</span>
              </span>
              <InteractiveTooltip
                align="right"
                code="MEMORANDUM FRO-001"
                explanation={`Issued whenever a bestie hasn't texted back within 48 business hours. This office handles renewals with ${OFFICE_OWNER_NAME} only — public, account-free, and filed on Form FRO-02.`}
              >
                <span className="text-[#A6A39D]">
                  DOC. FRO-001 / {OFFICE_OWNER_LINE}
                </span>
              </InteractiveTooltip>
            </div>
          </ScrollReveal>
        </section>

        {/* Hero Section */}
        <section className="relative mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
          <ParallaxAccent
            offset={18}
            className="pointer-events-none absolute -right-12 top-6 hidden select-none font-mono text-[10px] tracking-[0.26em] text-[#F04438]/12 uppercase lg:block"
          >
            {OFFICE_OWNER_LINE} · ARCHIVE 01
          </ParallaxAccent>

          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <ScrollReveal direction="headline">
                <h1 className="fro-headline text-4xl text-[#E9E6DF] sm:text-6xl lg:text-[64px]">
                  <span className="block font-mono text-xs font-medium not-italic tracking-[0.14em] text-[#A6A39D] sm:text-sm">
                    YOUR FRIENDSHIP WITH
                  </span>
                  {OFFICE_OWNER_NAME.toUpperCase()}{" "}
                  <span className="block text-[#F04438]">IS ON THE LINE.</span>
                </h1>
              </ScrollReveal>

              <ScrollReveal delay={0.08}>
                <p className="mt-5 max-w-xl text-base text-[#E9E6DF] sm:text-lg">
                  <strong className="font-semibold">
                    The government* needs proof you&apos;re still besties with{" "}
                    {OFFICE_OWNER_NAME}.
                  </strong>{" "}
                  <span className="mt-1 block text-[#A6A39D]">
                    File Form FRO-02, get an absurdly official certificate and
                    membership number, and send it to {OFFICE_OWNER_FIRST_NAME}{" "}
                    for the emotional damage. No account required.
                  </span>
                </p>
              </ScrollReveal>

              <ScrollReveal delay={0.14}>
                <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <MagneticButton
                    href="/renew"
                    variant="renewal"
                    sound="stamp"
                    className="w-full px-6 py-3.5 sm:w-auto"
                  >
                    <span>RENEW WITH {OFFICE_OWNER_FIRST_NAME.toUpperCase()}</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </MagneticButton>

                  <MagneticButton
                    href="/verify"
                    variant="ghost"
                    className="w-full px-6 py-3.5 sm:w-auto"
                  >
                    <span>VERIFY A CERTIFICATE</span>
                    <ArrowRight className="h-4 w-4" />
                  </MagneticButton>
                </div>

                <Link
                  href="/tree"
                  className="mt-4 inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.12em] text-[#64C78B] uppercase transition-colors hover:text-[#86dfb0]"
                >
                  <TreePine className="h-3.5 w-3.5" />
                  <span className="fro-link-underline">
                    Visit the 3D Friendship Christmas Tree
                  </span>
                  <span aria-hidden="true">↗</span>
                </Link>
              </ScrollReveal>

              <ScrollReveal delay={0.18}>
                <p className="mt-4 font-mono text-[11px] text-[#A6A39D]">
                  *Not a real government. Emotional damage possible. Public and
                  account-free — a certificate confirms your filing, never{" "}
                  {OFFICE_OWNER_FIRST_NAME}&apos;s automatic consent.
                </p>

                <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#393834] pt-4 font-mono text-[11px] tracking-[0.12em] uppercase">
                  <InteractiveTooltip
                    align="left"
                    code="DIVISION 01"
                    explanation={`Responsible for auditing group chat participation, snack bribery, and meme reciprocity with ${OFFICE_OWNER_NAME}.`}
                  >
                    <span className="text-[#A6A39D]">
                      01 / FRIENDSHIP COMPLIANCE DIVISION
                    </span>
                  </InteractiveTooltip>
                  <AnimatedStamp
                    label="NO REFUNDS"
                    tone="red"
                    tilt="left"
                    size="sm"
                  />
                </div>
              </ScrollReveal>
            </div>

            {/* Right Commissioner Visual Box */}
            <div className="lg:col-span-5">
              <ScrollReveal direction="scale" delay={0.1}>
                <TiltCard
                  cursorLabel="COMMISSIONER"
                  maxTilt={4}
                  className="fro-grid-bg overflow-hidden rounded-xl border border-[#F04438]/30 p-6 transition-colors hover:border-[#F04438]/70 sm:p-8"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] tracking-[0.14em] text-[#A6A39D] uppercase">
                      FIG 01. / COMMISSIONER {OFFICE_OWNER_NAME.toUpperCase()}
                    </span>
                    <AnimatedStamp
                      label="OFFICIALLY"
                      tone="red"
                      tilt="right"
                      size="sm"
                    />
                  </div>

                  <div className="my-6 flex flex-col items-center justify-center">
                    <FROMascot size="hero" mood="office" autoPeek priority />
                  </div>

                  <div className="flex items-end justify-between gap-4 border-t border-[#393834]/80 pt-4">
                    <div className="flex items-center gap-3">
                      <MemeReaction meme="doge" size="sm" animated />
                      <div>
                        <p className="font-mono text-xs italic text-[#E9E6DF]">
                          very legal.
                        </p>
                        <p className="font-mono text-xs italic text-[#A6A39D]">
                          much friendship.
                        </p>
                      </div>
                    </div>
                    <InteractiveTooltip
                      align="right"
                      code="CLEARANCE PROTOCOL"
                      explanation="Granted exclusively to cats wearing tiny sunglasses and crowns."
                    >
                      <span className="font-mono text-[10px] tracking-[0.12em] text-[#F04438] uppercase">
                        CLEARANCE: MAX
                      </span>
                    </InteractiveTooltip>
                  </div>
                </TiltCard>
              </ScrollReveal>
            </div>
          </div>
        </section>

        {/* Expiry Clock Strip */}
        <section className="border-y border-[#393834]/80 bg-[#141214]">
          <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
            <ScrollReveal className="max-w-md">
              <p className="font-mono text-[10px] tracking-[0.14em] text-[#F04438] uppercase">
                ▲ THE FRIENDSHIP EXPIRY CLOCK
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#E9E6DF] sm:text-3xl">
                Time left before {OFFICE_OWNER_FIRST_NAME} becomes a stranger.
              </h2>
              <p className="mt-2 font-mono text-xs text-[#A6A39D]">
                Snapshot at annual cycle. No, you cannot pause time. Filing with{" "}
                {OFFICE_OWNER_NAME} takes roughly ninety seconds and zero
                passwords.
              </p>
            </ScrollReveal>

            <ScrollReveal delay={0.08} className="w-full lg:max-w-xl">
              <ExpiryCountdown />
            </ScrollReveal>
          </div>
        </section>

        {/* How It Works */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <ScrollReveal direction="headline">
            <p className="font-mono text-[10px] tracking-[0.14em] text-[#F04438] uppercase">
              THE PROCEDURE
            </p>
            <h2 className="fro-headline mt-2 text-3xl text-[#E9E6DF] sm:text-4xl">
              RENEW WITH {OFFICE_OWNER_FIRST_NAME.toUpperCase()} OR FACE EMOTIONAL DAMAGE
            </h2>
          </ScrollReveal>

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            <ScrollReveal delay={0.04}>
              <HoverScale cursorLabel="STEP 01">
                <div className="h-full rounded-xl border border-[#393834] bg-[#191919] p-6 transition-colors hover:border-[#F04438]/60">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm font-bold text-[#F04438]">
                      01
                    </span>
                    <MemeReaction meme="laptop_cat" size="xs" animated />
                  </div>
                  <h3 className="mt-4 text-lg font-bold tracking-tight text-[#E9E6DF] uppercase">
                    FILE THE FORM
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#A6A39D]">
                    Open Form FRO-02, enter your details, pick a tier, and stamp
                    your consent. {OFFICE_OWNER_NAME} is already the only friend
                    on file — no sign-up, no login, no password to forget. A
                    group chat screenshot is still not a legal document.
                  </p>
                </div>
              </HoverScale>
            </ScrollReveal>

            <ScrollReveal delay={0.1}>
              <HoverScale cursorLabel="STEP 02">
                <div className="h-full rounded-xl border border-[#393834] bg-[#191919] p-6 transition-colors hover:border-[#F04438]/60">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm font-bold text-[#F04438]">
                      02
                    </span>
                    <MemeReaction meme="shocked_cat" size="xs" animated />
                  </div>
                  <h3 className="mt-4 text-lg font-bold tracking-tight text-[#E9E6DF] uppercase">
                    GET STAMPED &amp; EMAILED
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#A6A39D]">
                    Your application to renew with {OFFICE_OWNER_NAME} is filed
                    in the registry and an official APPROVED certificate with
                    its own membership number lands in your inbox. Very binding.
                    Mostly imaginary.
                  </p>
                </div>
              </HoverScale>
            </ScrollReveal>

            <ScrollReveal delay={0.16}>
              <HoverScale cursorLabel="STEP 03">
                <div className="h-full rounded-xl border border-[#393834] bg-[#191919] p-6 transition-colors hover:border-[#F04438]/60">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm font-bold text-[#F04438]">
                      03
                    </span>
                    <MemeReaction meme="thumbs_up_cat" size="xs" animated />
                  </div>
                  <h3 className="mt-4 text-lg font-bold tracking-tight text-[#E9E6DF] uppercase">
                    GET {OFFICE_OWNER_FIRST_NAME.toUpperCase()}&apos;S EXPLICIT YES
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#A6A39D]">
                    Your filing is an invitation to {OFFICE_OWNER_FIRST_NAME} —
                    clearly marked as pending consent, never as accepted. Mutual
                    renewal only counts once {OFFICE_OWNER_FIRST_NAME} actually
                    tells you yes.
                  </p>
                </div>
              </HoverScale>
            </ScrollReveal>
          </div>
        </section>

        {/* Dramatic Membership Card Preview & Tiers */}
        <section className="relative border-t border-[#393834]/80 bg-[#131113]">
          <ParallaxAccent
            offset={22}
            className="pointer-events-none absolute left-6 top-6 hidden select-none font-mono text-[10px] tracking-[0.25em] text-[#F04438]/12 uppercase lg:block"
          >
            SPECIMEN CREDENTIAL // FRO-ID
          </ParallaxAccent>

          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <div className="grid items-start gap-10 lg:grid-cols-12">
              <ScrollReveal direction="scale" className="lg:col-span-6">
                <p className="font-mono text-[10px] tracking-[0.14em] text-[#F04438] uppercase">
                  SPECIMEN CREDENTIAL / FRO-ID
                </p>
                <h2 className="fro-headline mt-2 text-3xl text-[#E9E6DF] sm:text-4xl">
                  OFFICIAL FRIENDSHIP LICENSE
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#A6A39D]">
                  Every application to renew with {OFFICE_OWNER_NAME} is issued
                  a timestamped membership number. Public verification shows
                  only the tier, status, and dates — never emails or personal
                  messages.
                </p>

                <div className="mt-6">
                  <MembershipCard
                    isSpecimen
                    membershipNumber="FRO-2026-0001A1"
                    tier="Certified Bestie"
                    status="active"
                    issueDate="2026-01-01T00:00:00.000Z"
                    expiryDate="2027-01-01T00:00:00.000Z"
                    memberOneName="YOUR NAME HERE"
                    memberTwoName={OFFICE_OWNER_NAME.toUpperCase()}
                  />
                </div>
              </ScrollReveal>

              <div className="lg:col-span-6">
                <ScrollReveal direction="headline">
                  <InteractiveTooltip
                    align="left"
                    code="FEE SCHEDULE"
                    explanation="All tiers cost $0.00. Emotional maintenance and emergency coffee remain your responsibility."
                  >
                    <p className="font-mono text-[10px] tracking-[0.14em] text-[#F04438] uppercase">
                      COSMETIC CLEARANCE TIERS (ZERO COST)
                    </p>
                  </InteractiveTooltip>
                  <h3 className="mt-2 text-2xl font-bold text-[#E9E6DF] uppercase">
                    CHOOSE YOUR LEVEL OF NONSENSE
                  </h3>
                </ScrollReveal>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  {MEMBERSHIP_TIERS.map((tierKey, idx) => {
                    const tier = TIER_CONFIGS[tierKey];
                    return (
                      <ScrollReveal key={tier.id} delay={idx * 0.06}>
                        <HoverScale cursorLabel={tier.code}>
                          <div className="h-full rounded-xl border border-[#393834] bg-[#191919] p-4 transition-colors hover:border-[#F04438]/60">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-[10px] tracking-[0.12em] text-[#F04438] uppercase">
                                {tier.code}
                              </span>
                              {tier.asset === "crown_cat" ? (
                                <FROMascot size="xs" animated={false} />
                              ) : (
                                <MemeReaction
                                  meme={tier.asset}
                                  size="xs"
                                  animated
                                />
                              )}
                            </div>
                            <h4 className="mt-2 text-base font-bold text-[#E9E6DF]">
                              {tier.id}
                            </h4>
                            <p className="mt-1 text-xs leading-relaxed text-[#A6A39D]">
                              {tier.tagline}
                            </p>
                          </div>
                        </HoverScale>
                      </ScrollReveal>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Official Notices & Verification CTA */}
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="grid gap-5 md:grid-cols-3">
            <ScrollReveal delay={0.04}>
              <HoverScale cursorLabel="NOTICE 04-A">
                <div className="flex h-full items-start gap-4 rounded-xl border border-[#393834] bg-[#191919] p-5 transition-colors hover:border-[#F04438]/55">
                  <MemeReaction meme="screaming_cat" size="sm" animated />
                  <div>
                    <p className="font-mono text-[10px] tracking-[0.12em] text-[#F04438] uppercase">
                      NOTICE 04-A / EXPIRY POLICY
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#A6A39D]">
                      Expired memberships emit loud cat energy until both
                      parties agree to renew. The Bureau can only file your half
                      of the paperwork.
                    </p>
                  </div>
                </div>
              </HoverScale>
            </ScrollReveal>

            <ScrollReveal delay={0.1}>
              <HoverScale cursorLabel="NOTICE 04-B">
                <div className="flex h-full items-start gap-4 rounded-xl border border-[#393834] bg-[#191919] p-5 transition-colors hover:border-[#E5B85C]/55">
                  <MemeReaction meme="crying_cat" size="sm" animated />
                  <div>
                    <p className="font-mono text-[10px] tracking-[0.12em] text-[#E5B85C] uppercase">
                      NOTICE 04-B / {OFFICE_OWNER_FIRST_NAME.toUpperCase()}&apos;S CONSENT
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#A6A39D]">
                      Filing a renewal is not the same as {OFFICE_OWNER_FIRST_NAME}{" "}
                      agreeing. {OFFICE_OWNER_NAME} is the only friend on file,
                      any notice sent is only an invitation, and mutual renewal
                      requires {OFFICE_OWNER_FIRST_NAME}&apos;s explicit yes. No
                      forged signatures.
                    </p>
                  </div>
                </div>
              </HoverScale>
            </ScrollReveal>

            <ScrollReveal delay={0.16}>
              <HoverScale cursorLabel="NOTICE 04-C">
                <div className="flex h-full items-start gap-4 rounded-xl border border-[#393834] bg-[#191919] p-5 transition-colors hover:border-[#64C78B]/55">
                  <MemeReaction meme="flower_cat" size="sm" animated />
                  <div>
                    <p className="font-mono text-[10px] tracking-[0.12em] text-[#64C78B] uppercase">
                      NOTICE 04-C / PUBLIC REGISTRY
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#A6A39D]">
                      Already hold a certificate?{" "}
                      <Link
                        href="/verify"
                        className="fro-link-underline inline-flex items-center gap-1 font-semibold text-[#E9E6DF]"
                      >
                        <ShieldCheck className="h-3 w-3 text-[#64C78B]" />
                        Verify an ID
                      </Link>{" "}
                      without leaking anyone&apos;s inbox.
                    </p>
                  </div>
                </div>
              </HoverScale>
            </ScrollReveal>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
