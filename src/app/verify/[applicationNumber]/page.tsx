import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { DownloadCardPdfButton } from "@/components/DownloadCardPdfButton";
import { Footer } from "@/components/Footer";
import { MemeReaction } from "@/components/MemeReaction";
import { Navbar } from "@/components/Navbar";
import { AnimatedStamp } from "@/components/motion/AnimatedStamp";
import { InteractiveTooltip } from "@/components/motion/InteractiveTooltip";
import { ScrollReveal } from "@/components/motion/ScrollReveal";
import { ConfigurationNotice, ErrorState } from "@/components/StateViews";
import { getPublicApplicationStatus } from "@/lib/data/applications";
import { formatOfficialDate } from "@/lib/dates";
import { getTierConfig } from "@/lib/tiers";
import { applicationNumberSchema } from "@/lib/validations";
import type { RenewalApplicationStatus } from "@/lib/types";

// Registry status must reflect the latest database row on every request.
export const dynamic = "force-dynamic";

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

const STATUS_PRESENTATION: Record<
  RenewalApplicationStatus,
  {
    headline: string;
    stamp: string;
    tone: "red" | "success" | "warning" | "muted";
    meme: "flower_cat" | "hmm_doge" | "thumbs_up_cat" | "crying_cat";
    message: string;
  }
> = {
  approved: {
    headline: "CERTIFIED & APPROVED.",
    stamp: "APPROVED",
    tone: "red",
    meme: "flower_cat",
    message:
      "The Office has approved this renewal filing and issued a one-year certificate. This confirms the applicant's filing only — it does not record or imply that the friend being renewed has consented. A friendship is mutually renewed only after that friend explicitly agrees.",
  },
  invited: {
    headline: "INVITATION PENDING.",
    stamp: "INVITED",
    tone: "warning",
    meme: "hmm_doge",
    message:
      "An invitation has been noted for the friend being renewed. No consent has been recorded yet, and the friendship is not treated as mutually renewed until that friend explicitly agrees.",
  },
  mutually_renewed: {
    headline: "MUTUALLY RENEWED.",
    stamp: "MUTUALLY RENEWED",
    tone: "success",
    meme: "thumbs_up_cat",
    message:
      "Both parties have explicitly consented to this renewal. The certificate is valid for one annual cycle. Please continue sending memes responsibly.",
  },
  declined: {
    headline: "RENEWAL DECLINED.",
    stamp: "DECLINED",
    tone: "red",
    meme: "crying_cat",
    message:
      "This renewal filing was declined. Existing emotional rights remain intact, though Sunday memes may be deeply awkward for the foreseeable future.",
  },
};

export default async function PublicVerificationDetailPage({
  params,
}: {
  params: Promise<{ applicationNumber: string }>;
}) {
  const { applicationNumber } = await params;
  const decoded = safeDecode(applicationNumber).trim().toUpperCase();

  const numberCheck = applicationNumberSchema.safeParse(decoded);
  if (!numberCheck.success) {
    return (
      <div className="flex min-h-screen flex-col bg-[#101010] text-[#E9E6DF]">
        <Navbar activeSection="verify" />
        <main className="flex flex-1 items-center px-4 py-12 sm:px-6">
          <ErrorState
            code="FRO-REG-400 / MALFORMED NUMBER"
            meme="confused_cat"
            title="THAT ID LOOKS SUSPICIOUS."
            description={`"${decoded}" does not match the official format FRO-YYYY-XXXXXX (for example FRO-2026-A1B2C3). Check your certificate and try again.`}
            homeHref="/verify"
            homeLabel="SEARCH ANOTHER ID"
          />
        </main>
        <Footer />
      </div>
    );
  }

  const lookup = await getPublicApplicationStatus(decoded);

  if (!lookup.configured) {
    return (
      <div className="flex min-h-screen flex-col bg-[#101010] text-[#E9E6DF]">
        <Navbar activeSection="verify" />
        <main className="flex flex-1 items-center px-4 py-12 sm:px-6">
          <ConfigurationNotice context="public certificate verification" />
        </main>
        <Footer />
      </div>
    );
  }

  if (!lookup.ok) {
    return (
      <div className="flex min-h-screen flex-col bg-[#101010] text-[#E9E6DF]">
        <Navbar activeSection="verify" />
        <main className="flex flex-1 items-center px-4 py-12 sm:px-6">
          <ErrorState
            code="FRO-REG-503 / REGISTRY UNAVAILABLE"
            meme="laptop_cat"
            title="THE REGISTRY IS NOT READY."
            description="The public lookup function could not be reached. Make sure supabase/migrations/0001_renewal_applications.sql has been applied to your Supabase project, then try again."
            homeHref="/verify"
            homeLabel="TRY ANOTHER ID"
          />
        </main>
        <Footer />
      </div>
    );
  }

  const result = lookup.result;

  if (!result?.found) {
    return (
      <div className="flex min-h-screen flex-col bg-[#101010] text-[#E9E6DF]">
        <Navbar activeSection="verify" />
        <main className="flex flex-1 items-center px-4 py-12 sm:px-6">
          <ErrorState
            code="FRO-REG-404 / NO RECORD"
            meme="crying_cat"
            title="CERTIFICATE NOT FOUND."
            description={`No friendship certificate matches "${decoded}". Double-check the number on the certificate, or file a renewal application to get one.`}
            homeHref="/verify"
            homeLabel="SEARCH ANOTHER ID"
          />
        </main>
        <Footer />
      </div>
    );
  }

  const status = (result.status ?? "approved") as RenewalApplicationStatus;
  const presentation = STATUS_PRESENTATION[status] ?? STATUS_PRESENTATION.approved;
  const tierConfig = getTierConfig(result.friendship_tier);
  const filedDate = result.created_at
    ? formatOfficialDate(result.created_at)
    : "Unknown";
  const validUntil = result.valid_until
    ? formatOfficialDate(result.valid_until)
    : result.created_at
    ? formatOfficialDate(
        new Date(new Date(result.created_at).setUTCFullYear(new Date(result.created_at).getUTCFullYear() + 1))
      )
    : "Unknown";

  const publicRows: Array<{ label: string; value: string; accent?: boolean }> = [
    { label: "Application / Membership No.", value: result.application_number ?? decoded, accent: true },
    { label: "Friendship tier", value: tierConfig.id },
    { label: "Filing date", value: filedDate },
    { label: "Validity period", value: `1 year · until ${validUntil}`, accent: true },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#101010] text-[#E9E6DF]">
      <Navbar activeSection="verify" />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6">
        <div className="mb-6 flex items-center justify-between gap-4">
          <Link
            href="/verify"
            className="fro-link-underline font-mono text-xs tracking-[0.12em] text-[#A6A39D] uppercase hover:text-[#E9E6DF]"
          >
            ← LOOK UP ANOTHER ID
          </Link>
          <InteractiveTooltip
            align="right"
            code="PRIVACY GUARANTEE"
            explanation="Names, email addresses, personal messages, and rejected complaints are completely redacted from public lookups."
          >
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.14em] text-[#64C78B] uppercase">
              <ShieldCheck className="h-3.5 w-3.5" />
              PRIVACY-SAFE PUBLIC RECORD
            </span>
          </InteractiveTooltip>
        </div>

        <div className="space-y-6">
          <ScrollReveal direction="up">
            <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-[#393834] bg-[#191919] p-5 transition-colors hover:border-[#F04438]/45 sm:flex-row sm:items-center">
              <div>
                <p className="font-mono text-[10px] tracking-[0.14em] text-[#F04438] uppercase">
                  PUBLIC VERIFICATION REPORT
                </p>
                <h1 className="fro-headline mt-1 text-2xl text-[#E9E6DF] sm:text-3xl">
                  {presentation.headline}
                </h1>
                <p className="mt-1 font-mono text-xs text-[#A6A39D]">
                  Record retrieved from the public registry. No personal
                  information is shown.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <AnimatedStamp
                  label={presentation.stamp}
                  tone={presentation.tone}
                  size="sm"
                  animateSlam
                />
                <MemeReaction meme={presentation.meme} size="sm" animated />
              </div>
            </div>
          </ScrollReveal>

          <ScrollReveal direction="scale" delay={0.08}>
            <div className="fro-grid-bg relative overflow-hidden rounded-xl border border-[#393834] p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[10px] tracking-[0.14em] text-[#A6A39D] uppercase">
                  PUBLIC REGISTRY EXTRACT / FRO-ID
                </span>
                <span
                  className={`rounded border px-2 py-0.5 font-mono text-[10px] tracking-[0.12em] uppercase ${tierConfig.badgeClass}`}
                >
                  {tierConfig.code} · {tierConfig.badgeText}
                </span>
              </div>

              <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center">
                <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-lg border border-[#393834] bg-[#101010] p-2">
                  <MemeReaction meme={presentation.meme} size="sm" animated={false} />
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="fro-headline text-2xl text-[#E9E6DF] sm:text-3xl">
                    {tierConfig.id}
                  </h2>
                  <p className="mt-1 font-mono text-[11px] text-[#A6A39D]">
                    Holders: <span className="text-[#E9E6DF]">REDACTED IN PUBLIC RECORD</span>
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#A6A39D]">
                    {tierConfig.tagline}
                  </p>
                </div>
              </div>

              <dl className="mt-6 grid gap-3 border-t border-[#393834]/70 pt-5 sm:grid-cols-2">
                {publicRows.map((row) => (
                  <div
                    key={row.label}
                    className="rounded-lg border border-[#393834] bg-[#101010] p-3.5"
                  >
                    <dt className="font-mono text-[10px] tracking-[0.12em] text-[#A6A39D] uppercase">
                      {row.label}
                    </dt>
                    <dd
                      className={`mt-1 text-sm font-semibold ${
                        row.accent ? "font-mono text-[#64C78B]" : "text-[#E9E6DF]"
                      }`}
                    >
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>

              <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-t border-[#393834]/70 pt-4">
                <div className="flex flex-col gap-3">
                  <span
                    className="fro-barcode block h-5 w-44 opacity-80 sm:w-56"
                    aria-hidden="true"
                  />
                  <div>
                    <DownloadCardPdfButton
                      label="DOWNLOAD PUBLIC PDF ID"
                      card={{
                        membershipNumber: result.application_number ?? decoded,
                        tier: tierConfig.id,
                        statusLabel: presentation.stamp,
                        stampLabel: presentation.stamp,
                        stampTone: presentation.tone,
                        issueDate: result.created_at ?? filedDate,
                        expiryDate: result.valid_until ?? validUntil,
                        memberOneName: "REDACTED IN PUBLIC RECORD",
                        assetKey: presentation.meme,
                        isPublicExtract: true,
                      }}
                    />
                  </div>
                </div>
                <AnimatedStamp
                  label={presentation.stamp}
                  tone={presentation.tone}
                  tilt="left"
                />
              </div>
            </div>
          </ScrollReveal>

          <ScrollReveal delay={0.12}>
            <div className="rounded-xl border border-[#E5B85C]/35 bg-[#1B1610] p-5">
              <p className="font-mono text-[10px] tracking-[0.14em] text-[#E5B85C] uppercase">
                OFFICIAL INTERPRETATION / READ CAREFULLY
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[#A6A39D]">
                {presentation.message}
              </p>
            </div>
          </ScrollReveal>

          <ScrollReveal delay={0.16}>
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#393834] bg-[#191919] p-4">
              <p className="text-xs text-[#A6A39D]">
                Need your own absurdly official certificate?
              </p>
              <Link
                href="/renew"
                className="rounded-lg border border-[#F04438]/50 bg-[#191919] px-4 py-2 font-mono text-[11px] font-semibold tracking-[0.12em] text-[#E9E6DF] uppercase transition-colors hover:border-[#F04438] hover:bg-[#F04438]/15"
              >
                FILE FORM FRO-02 ↗
              </Link>
            </div>
          </ScrollReveal>
        </div>
      </main>

      <Footer />
    </div>
  );
}
