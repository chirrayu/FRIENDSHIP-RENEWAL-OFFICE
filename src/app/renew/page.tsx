import type { Metadata } from "next";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { ApplicationForm } from "@/components/ApplicationForm";
import { Footer } from "@/components/Footer";
import { FROMascot } from "@/components/FROMascot";
import { MemeReaction } from "@/components/MemeReaction";
import { Navbar } from "@/components/Navbar";
import { InteractiveTooltip } from "@/components/motion/InteractiveTooltip";
import { ScrollReveal } from "@/components/motion/ScrollReveal";
import { OFFICE_OWNER_LINE, OFFICE_OWNER_NAME } from "@/lib/owner";

export const metadata: Metadata = {
  title: `File Form FRO-02 — Renew with ${OFFICE_OWNER_NAME}`,
  description: `Officially renew your friendship with ${OFFICE_OWNER_NAME}. Public, account-free application with an absurdly official certificate, membership number, and approval stamp.`,
};

export default function RenewPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#101010] text-[#E9E6DF]">
      <Navbar activeSection="renew" />

      <main className="relative flex-1 overflow-x-clip">
        <section className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#F04438]/30 bg-[#1B1215] px-4 py-2.5 font-mono text-[10px] tracking-[0.14em] uppercase sm:text-[11px]">
            <span className="inline-flex items-center gap-2 text-[#F04438]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#F04438]" />
              <span>▲ FORM FRO-02 / RENEWAL WITH {OFFICE_OWNER_NAME.toUpperCase()}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#64C78B]">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              PUBLIC · NO ACCOUNT · NO PASSWORD
            </span>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-10 pt-8 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
            <div>
              <ScrollReveal direction="headline">
                <p className="font-mono text-[10px] tracking-[0.14em] text-[#F04438] uppercase">
                  {OFFICE_OWNER_LINE} / FILING WINDOW 01
                </p>
                <h1 className="fro-headline mt-2 text-4xl text-[#E9E6DF] sm:text-5xl">
                  OFFICIALLY RENEW{" "}
                  <span className="block break-words text-[#F04438]">
                    WITH {OFFICE_OWNER_NAME.toUpperCase()}.
                  </span>
                </h1>
              </ScrollReveal>
              <ScrollReveal delay={0.08}>
                <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#A6A39D] sm:text-base">
                  Complete Form FRO-02 below and the Bureau will file your
                  application to renew your friendship with{" "}
                  <strong className="text-[#E9E6DF]">{OFFICE_OWNER_NAME}</strong>,
                  mint an official membership number, and email you an APPROVED
                  certificate with an unreasonable amount of ceremony. It takes
                  about ninety seconds, creates no account, and{" "}
                  {OFFICE_OWNER_NAME} is already the only friend on file.
                </p>
              </ScrollReveal>
              <ScrollReveal delay={0.12}>
                <div className="mt-4 flex flex-wrap items-center gap-4">
                  <Link
                    href="/"
                    className="fro-link-underline inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.1em] text-[#A6A39D] uppercase transition-colors hover:text-[#E9E6DF]"
                  >
                    <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                    BACK TO THE OFFICE
                  </Link>
                  <InteractiveTooltip
                    align="left"
                    code="STATUTE FRO-02"
                    explanation={`Form FRO-02 has zero legal authority anywhere on Earth, yet remains emotionally binding. It only handles renewals with ${OFFICE_OWNER_NAME}; your data is stored privately and never shown publicly.`}
                  >
                    <span className="font-mono text-[10px] text-[#A6A39D]">
                      FORM FRO-02 / REV. 2026
                    </span>
                  </InteractiveTooltip>
                </div>
              </ScrollReveal>
            </div>

            <ScrollReveal
              direction="scale"
              delay={0.1}
              className="hidden shrink-0 items-center gap-3 sm:flex"
            >
              <div className="rounded-xl border border-[#393834] bg-[#171214] p-3">
                <MemeReaction meme="laptop_cat" size="sm" animated />
              </div>
              <div className="rounded-xl border border-[#F04438]/30 bg-[#171214] p-3">
                <FROMascot size="sm" mood="renew" interactive={false} />
              </div>
            </ScrollReveal>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
          <ApplicationForm />
        </section>
      </main>

      <Footer />
    </div>
  );
}
