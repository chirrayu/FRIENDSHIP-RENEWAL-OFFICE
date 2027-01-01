import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Lock, TreePine } from "lucide-react";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { AnimatedStamp } from "@/components/motion/AnimatedStamp";
import { ChristmasTreeExperience } from "@/components/tree/ChristmasTreeExperience";
import { getApplicantTreeEntries } from "@/lib/data/applications";
import { OFFICE_OWNER_FIRST_NAME, OFFICE_OWNER_LINE, OFFICE_OWNER_NAME } from "@/lib/owner";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `3D Friendship Tree — ${OFFICE_OWNER_NAME}`,
  description: `Interactive low-poly 3D Christmas tree displaying everyone who filed Form FRO-02 with ${OFFICE_OWNER_NAME}. Names only — private messages stay sealed.`,
};

export default async function TreePage() {
  const data = await getApplicantTreeEntries();

  return (
    <div className="flex min-h-screen flex-col bg-[#101010] text-[#E9E6DF]">
      <Navbar activeSection="tree" />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        {/* Header */}
        <section className="mb-7 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="inline-flex items-center gap-2 font-mono text-[10px] tracking-[0.14em] text-[#64C78B] uppercase">
              <TreePine className="h-3.5 w-3.5" />
              <span>EXHIBIT 04 / {OFFICE_OWNER_LINE}</span>
            </p>
            <h1 className="fro-headline mt-2 text-3xl text-[#E9E6DF] sm:text-5xl">
              THE FRIENDSHIP{" "}
              <span className="text-[#F04438]">CHRISTMAS TREE.</span>
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#A6A39D] sm:text-base">
              Every person who filed Form FRO-02 gets a glowing low-poly ornament
              on {OFFICE_OWNER_FIRST_NAME}&apos;s tree. Spin around, click any
              bauble, and spot your name —{" "}
              <span className="text-[#E9E6DF]">
                personal messages and emails remain strictly sealed.
              </span>
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <AnimatedStamp label="NAMES ONLY" tone="success" tilt="left" size="sm" />
            <Link
              href="/renew"
              className="inline-flex items-center gap-1.5 rounded-md border border-[#F04438]/60 bg-[#F04438] px-4 py-2.5 font-mono text-[11px] font-semibold tracking-[0.12em] text-white uppercase transition-colors hover:bg-[#d93a2f]"
            >
              <span>ADD YOUR NAME</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>

        {/* Interactive 3D Tree + Searchable Roll Call */}
        <ChristmasTreeExperience
          entries={data.entries}
          configured={data.configured}
          loadError={data.message}
        />

        {/* Privacy Notice Footer Card */}
        <section className="mt-6 flex flex-col gap-3 rounded-xl border border-[#393834]/80 bg-[#141214] p-4 font-mono text-[11px] text-[#A6A39D] sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2">
            <Lock className="h-3.5 w-3.5 shrink-0 text-[#F04438]" />
            <span>
              PRIVACY PROTOCOL: Only applicant names, tier colors, and filing
              dates are projected on this page. Personal notes, email addresses,
              and receipt numbers never leave the server.
            </span>
          </p>
          <Link
            href="/verify"
            className="fro-link-underline shrink-0 font-medium text-[#E9E6DF] uppercase"
          >
            VERIFY A CERTIFICATE ↗
          </Link>
        </section>
      </main>

      <Footer />
    </div>
  );
}