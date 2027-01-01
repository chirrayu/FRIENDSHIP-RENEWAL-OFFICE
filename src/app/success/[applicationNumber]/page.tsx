import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  CalendarClock,
  Mail,
  MailCheck,
  ShieldCheck,
  TreePine,
} from "lucide-react";
import { ConfettiBurst } from "@/components/ConfettiBurst";
import { Footer } from "@/components/Footer";
import { FROMascot } from "@/components/FROMascot";
import { MembershipCard } from "@/components/MembershipCard";
import { MemeReaction } from "@/components/MemeReaction";
import { Navbar } from "@/components/Navbar";
import { ConfigurationNotice, ErrorState } from "@/components/StateViews";
import { AnimatedStamp } from "@/components/motion/AnimatedStamp";
import { InteractiveTooltip } from "@/components/motion/InteractiveTooltip";
import { MagneticButton } from "@/components/motion/MagneticButton";
import { ScrollReveal } from "@/components/motion/ScrollReveal";
import { getApplicationByNumber } from "@/lib/data/applications";
import {
  addOneYear,
  formatOfficialDate,
  formatShortDate,
} from "@/lib/dates";
import { getSiteUrl, isSupabaseServerConfigured } from "@/lib/env";
import {
  maskEmail,
  verifyDeliveryToken,
  verifyReceiptToken,
} from "@/lib/security/signing";
import { getTierConfig } from "@/lib/tiers";
import { applicationNumberSchema } from "@/lib/validations";

export const metadata: Metadata = {
  title: "Official Friendship Renewal Certificate — FRO",
  description: "Your official Friendship Renewal Office certificate and membership number.",
  robots: { index: false, follow: false },
};

// Private, per-request certificate: never statically cached or shared.
export const dynamic = "force-dynamic";

type EmailStatus = "sent" | "not_configured" | "failed" | null;

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function parseEmailStatus(value: string | undefined): EmailStatus {
  if (value === "sent" || value === "not_configured" || value === "failed") {
    return value;
  }
  return null;
}

export default async function RenewalSuccessPage({
  params,
  searchParams,
}: {
  params: Promise<{ applicationNumber: string }>;
  searchParams: Promise<{
    token?: string;
    email?: string;
    invite?: string;
    delivery?: string;
  }>;
}) {
  const { applicationNumber } = await params;
  const query = await searchParams;
  const decoded = safeDecode(applicationNumber).trim().toUpperCase();

  const numberCheck = applicationNumberSchema.safeParse(decoded);
  const tokenValid =
    numberCheck.success && verifyReceiptToken(decoded, query.token ?? null);

  if (!numberCheck.success || !tokenValid) {
    return (
      <div className="flex min-h-screen flex-col bg-[#101010] text-[#E9E6DF]">
        <Navbar activeSection="renew" />
        <main className="flex flex-1 items-center px-4 py-12 sm:px-6">
          <ErrorState
            code="FRO-403 / RECEIPT TOKEN REQUIRED"
            meme="crying_cat"
            title="THIS CERTIFICATE IS SEALED."
            description="This receipt link is missing a valid private token. Use the exact link from your confirmation email, or file a new application if you lost it."
            homeHref="/renew"
            homeLabel="FILE A NEW APPLICATION"
          />
        </main>
        <Footer />
      </div>
    );
  }

  if (!isSupabaseServerConfigured()) {
    return (
      <div className="flex min-h-screen flex-col bg-[#101010] text-[#E9E6DF]">
        <Navbar activeSection="renew" />
        <main className="flex flex-1 items-center px-4 py-12 sm:px-6">
          <ConfigurationNotice context="official certificate retrieval" />
        </main>
        <Footer />
      </div>
    );
  }

  const record = await getApplicationByNumber(decoded);
  if (!record) {
    return (
      <div className="flex min-h-screen flex-col bg-[#101010] text-[#E9E6DF]">
        <Navbar activeSection="renew" />
        <main className="flex flex-1 items-center px-4 py-12 sm:px-6">
          <ErrorState
            code="FRO-404 / FILE NOT FOUND"
            meme="confused_cat"
            title="NO SUCH PAPERWORK ON FILE."
            description={`The registry has no application numbered "${decoded}". If you just submitted it, make sure the renewal_applications migration has been applied to Supabase.`}
            homeHref="/renew"
            homeLabel="FILE A NEW APPLICATION"
          />
        </main>
        <Footer />
      </div>
    );
  }

  // Only trust delivery statuses that carry a valid HMAC from the API.
  const parsedEmailStatus = parseEmailStatus(query.email);
  const parsedInviteStatus = parseEmailStatus(query.invite);
  const inviteTokenStatus =
    query.invite === undefined ? "none" : parsedInviteStatus;
  const deliveryVerified =
    parsedEmailStatus !== null &&
    inviteTokenStatus !== null &&
    verifyDeliveryToken(
      decoded,
      parsedEmailStatus,
      inviteTokenStatus,
      query.delivery
    );
  const emailStatus = deliveryVerified ? parsedEmailStatus : null;
  const inviteStatus = deliveryVerified ? parsedInviteStatus : null;

  const createdAt = new Date(record.created_at);
  const validUntil = addOneYear(createdAt);
  const renewalDate = formatOfficialDate(createdAt);
  const validUntilDate = formatOfficialDate(validUntil);
  const tierConfig = getTierConfig(record.friendship_tier);
  const verifyUrl = `${getSiteUrl()}/verify/${record.application_number}`;

  // Only show the long status text when the applicant actually reached this
  // page from a fresh submission (query params present).
  const hasDeliveryReport = emailStatus !== null;

  return (
    <div className="flex min-h-screen flex-col bg-[#101010] text-[#E9E6DF]">
      <ConfettiBurst />
      <Navbar activeSection="renew" />

      <main className="relative flex-1 overflow-x-clip">
        <section className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#64C78B]/35 bg-[#111A14] px-4 py-2.5 font-mono text-[10px] tracking-[0.14em] uppercase sm:text-[11px]">
            <span className="inline-flex items-center gap-2 text-[#64C78B]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#64C78B]" />
              <span>● APPLICATION FILED / CERTIFICATE ISSUED</span>
            </span>
            <span className="text-[#A6A39D]">
              FILE {record.application_number}
            </span>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <ScrollReveal direction="up">
            <div className="fro-grid-bg relative overflow-hidden rounded-xl border border-[#F04438]/35 p-6 sm:p-8">
              <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
                <div className="max-w-2xl">
                  <p className="font-mono text-[10px] tracking-[0.14em] text-[#64C78B] uppercase">
                    FRIENDSHIP RENEWAL OFFICE™ / OFFICIAL CERTIFICATE OF RENEWAL
                  </p>
                  <h1 className="fro-headline mt-2 text-4xl text-[#E9E6DF] sm:text-5xl">
                    FRIENDSHIP{" "}
                    <span className="text-[#F04438]">RENEWED!</span>
                  </h1>
                  <p className="mt-4 text-sm leading-relaxed text-[#A6A39D] sm:text-base">
                    Pursuant to Bureau Ordinance 04-B, the application of{" "}
                    <strong className="text-[#E9E6DF]">{record.applicant_name}</strong>{" "}
                    to renew with{" "}
                    <strong className="text-[#E9E6DF]">{record.friend_name}</strong>{" "}
                    has been stamped, numbered, and entered into the permanent
                    nonsense registry. Please retain this certificate for
                    emotionally binding purposes.
                  </p>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <MagneticButton href="/" variant="ghost" className="px-5 py-2.5">
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                      <span>BACK TO THE OFFICE</span>
                    </MagneticButton>
                    <MagneticButton href="/renew" variant="renewal" className="px-5 py-2.5">
                      <span>FILE ANOTHER</span>
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </MagneticButton>
                  </div>
                </div>

                <div className="flex shrink-0 flex-col items-center gap-4 self-center">
                  <AnimatedStamp
                    label="APPROVED"
                    tone="red"
                    tilt="left"
                    size="xl"
                    animateSlam
                    className="fro-approved-halo"
                  />
                  <p className="font-mono text-[10px] tracking-[0.14em] text-[#A6A39D] uppercase">
                    MEMBERSHIP NO.{" "}
                    <span className="text-[#F04438]">{record.application_number}</span>
                  </p>
                  <FROMascot size="sm" mood="success" interactive={false} />
                </div>
              </div>
            </div>
          </ScrollReveal>

          <div className="mt-8 grid gap-6 lg:grid-cols-12">
            <ScrollReveal direction="scale" className="lg:col-span-7">
              <p className="mb-3 font-mono text-[10px] tracking-[0.14em] text-[#F04438] uppercase">
                YOUR OFFICIAL MEMBERSHIP CARD
              </p>
              <MembershipCard
                membershipNumber={record.application_number}
                tier={record.friendship_tier}
                status="active"
                issueDate={record.created_at}
                expiryDate={validUntil.toISOString()}
                memberOneName={record.applicant_name}
                memberTwoName={record.friend_name}
                verifyUrl={verifyUrl}
                animateStamp
              />
            </ScrollReveal>

            <div className="space-y-4 lg:col-span-5">
              {/* Email delivery status */}
              <ScrollReveal delay={0.06}>
                <div
                  className={`rounded-xl border p-5 ${
                    emailStatus === "sent"
                      ? "border-[#64C78B]/40 bg-[#111A14]"
                      : emailStatus === "not_configured" || emailStatus === "failed"
                      ? "border-[#E5B85C]/45 bg-[#1B1610]"
                      : "border-[#393834] bg-[#191919]"
                  }`}
                >
                  <div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.14em] uppercase">
                    {emailStatus === "sent" ? (
                      <MailCheck className="h-4 w-4 text-[#64C78B]" aria-hidden="true" />
                    ) : emailStatus === "not_configured" || emailStatus === "failed" ? (
                      <AlertCircle className="h-4 w-4 text-[#E5B85C]" aria-hidden="true" />
                    ) : (
                      <Mail className="h-4 w-4 text-[#A6A39D]" aria-hidden="true" />
                    )}
                    <span
                      className={
                        emailStatus === "sent"
                          ? "text-[#64C78B]"
                          : emailStatus === "not_configured" || emailStatus === "failed"
                          ? "text-[#E5B85C]"
                          : "text-[#A6A39D]"
                      }
                    >
                      EMAIL DELIVERY STATUS
                    </span>
                  </div>

                  {emailStatus === "sent" && (
                    <p className="mt-3 text-sm leading-relaxed text-[#E9E6DF]">
                      Your official APPROVED certificate was emailed to{" "}
                      <strong>{maskEmail(record.applicant_email)}</strong>. It
                      contains your membership number, tier, renewal date, and
                      validity period. Check spam if the Bureau&apos;s mailroom
                      gets overzealous.
                    </p>
                  )}

                  {emailStatus === "not_configured" && (
                    <p className="mt-3 text-sm leading-relaxed text-[#E9E6DF]">
                      <strong>Development mode:</strong> your application is
                      saved, but no email was sent because{" "}
                      <code className="rounded bg-[#222222] px-1.5 py-0.5 font-mono text-[11px]">
                        RESEND_API_KEY
                      </code>{" "}
                      is not configured on the server. Add it to enable real
                      delivery. Until a verified sender domain is available, the
                      office uses{" "}
                      <code className="rounded bg-[#222222] px-1.5 py-0.5 font-mono text-[11px]">
                        onboarding@resend.dev
                      </code>{" "}
                      for permitted testing.
                    </p>
                  )}

                  {emailStatus === "failed" && (
                    <p className="mt-3 text-sm leading-relaxed text-[#E9E6DF]">
                      <strong>Email not delivered:</strong> your application is
                      saved, but Resend rejected or could not deliver the
                      confirmation email. This page is still your official
                      receipt — print or screenshot it. If you are testing with{" "}
                      <code className="rounded bg-[#222222] px-1.5 py-0.5 font-mono text-[11px]">
                        onboarding@resend.dev
                      </code>
                      , Resend only delivers to the Resend account owner&apos;s
                      address until a verified domain is set.
                    </p>
                  )}

                  {emailStatus === null && (
                    <p className="mt-3 text-sm leading-relaxed text-[#A6A39D]">
                      This page does not include a delivery report (for example,
                      if you reloaded the link). The certificate below is your
                      official record; delivery status is reported only right
                      after filing.
                    </p>
                  )}

                  {hasDeliveryReport && record.friend_email && (
                    <div className="mt-4 border-t border-[#393834] pt-4">
                      <p className="font-mono text-[10px] tracking-[0.12em] text-[#E5B85C] uppercase">
                        FRIEND INVITATION NOTICE
                      </p>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#E9E6DF]">
                        {inviteStatus === "sent"
                          ? `An invitation-only notice was sent to the office inbox for ${record.friend_name} (${maskEmail(record.friend_email)}). It states clearly that ${record.friend_name} has not accepted and that mutual renewal requires ${record.friend_name}'s explicit consent.`
                          : inviteStatus === "not_configured"
                          ? `No invitation was emailed to ${record.friend_name} because Resend is not configured. Share your certificate with ${record.friend_name} yourself — and get an explicit yes.`
                          : inviteStatus === "failed"
                          ? `The invitation to ${record.friend_name} could not be delivered. Share your certificate with ${record.friend_name} yourself — and get an explicit yes.`
                          : `A notification address is configured for ${record.friend_name}. Any notice sent is framed strictly as an invitation, never as an acceptance. Mutual renewal requires an explicit yes.`}
                      </p>
                    </div>
                  )}
                </div>
              </ScrollReveal>

              {/* Certificate details */}
              <ScrollReveal delay={0.12}>
                <div className="rounded-xl border border-[#393834] bg-[#191919] p-5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-mono text-[10px] tracking-[0.14em] text-[#F04438] uppercase">
                      CERTIFICATE PARTICULARS
                    </p>
                    <InteractiveTooltip
                      align="right"
                      code="PRIVACY NOTE"
                      explanation="Public verification reveals only the application number, tier, status, and dates. Emails and personal messages are never public."
                    >
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#64C78B] uppercase">
                        <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                        PRIVATE
                      </span>
                    </InteractiveTooltip>
                  </div>

                  <dl className="mt-4 space-y-3 text-sm">
                    <div className="flex items-start justify-between gap-4 border-b border-[#393834]/70 pb-3">
                      <dt className="font-mono text-[10px] tracking-[0.1em] text-[#A6A39D] uppercase">
                        Membership / Application No.
                      </dt>
                      <dd className="text-right font-mono font-semibold text-[#F04438]">
                        {record.application_number}
                      </dd>
                    </div>
                    <div className="flex items-start justify-between gap-4 border-b border-[#393834]/70 pb-3">
                      <dt className="font-mono text-[10px] tracking-[0.1em] text-[#A6A39D] uppercase">
                        Applicant
                      </dt>
                      <dd className="text-right font-semibold text-[#E9E6DF]">
                        {record.applicant_name}
                      </dd>
                    </div>
                    <div className="flex items-start justify-between gap-4 border-b border-[#393834]/70 pb-3">
                      <dt className="font-mono text-[10px] tracking-[0.1em] text-[#A6A39D] uppercase">
                        Friend being renewed
                      </dt>
                      <dd className="text-right font-semibold text-[#E9E6DF]">
                        {record.friend_name}
                      </dd>
                    </div>
                    <div className="flex items-start justify-between gap-4 border-b border-[#393834]/70 pb-3">
                      <dt className="font-mono text-[10px] tracking-[0.1em] text-[#A6A39D] uppercase">
                        Friendship tier
                      </dt>
                      <dd className="text-right font-semibold text-[#E9E6DF]">
                        {tierConfig.id}
                      </dd>
                    </div>
                    <div className="flex items-start justify-between gap-4 border-b border-[#393834]/70 pb-3">
                      <dt className="font-mono text-[10px] tracking-[0.1em] text-[#A6A39D] uppercase">
                        Renewal date
                      </dt>
                      <dd className="text-right font-mono text-xs text-[#E9E6DF]">
                        {renewalDate}
                      </dd>
                    </div>
                    <div className="flex items-start justify-between gap-4">
                      <dt className="font-mono text-[10px] tracking-[0.1em] text-[#A6A39D] uppercase">
                        Validity period
                      </dt>
                      <dd className="text-right font-mono text-xs font-semibold text-[#64C78B]">
                        1 year · until {validUntilDate}
                      </dd>
                    </div>
                  </dl>
                </div>
              </ScrollReveal>

              {record.personal_message && (
                <ScrollReveal delay={0.18}>
                  <div className="rounded-xl border border-[#393834] bg-[#191919] p-5">
                    <p className="font-mono text-[10px] tracking-[0.14em] text-[#F04438] uppercase">
                      ATTACHED PETITION STATEMENT
                    </p>
                    <p className="mt-3 text-sm italic leading-relaxed text-[#E9E6DF]">
                      &ldquo;{record.personal_message}&rdquo;
                    </p>
                    <p className="mt-2 font-mono text-[10px] text-[#A6A39D]">
                      — {record.applicant_name}, {formatShortDate(createdAt)}
                    </p>
                  </div>
                </ScrollReveal>
              )}
            </div>
          </div>

          {/* Friend consent reminder */}
          <ScrollReveal delay={0.08} className="mt-8">
            <div className="flex flex-col items-start gap-4 rounded-xl border border-[#E5B85C]/35 bg-[#1B1610] p-5 sm:flex-row sm:items-center sm:gap-6 sm:p-6">
              <MemeReaction meme="hmm_doge" size="sm" animated />
              <div className="flex-1">
                <p className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.14em] text-[#E5B85C] uppercase">
                  <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                  WHAT THIS CERTIFICATE DOES — AND DOES NOT — MEAN
                </p>
                <p className="mt-2 text-sm leading-relaxed text-[#A6A39D]">
                  This certificate confirms{" "}
                  <strong className="text-[#E9E6DF]">your</strong> renewal
                  filing for {tierConfig.id} with {record.friend_name}. It does
                  not mean {record.friend_name} has accepted, agreed, or even
                  seen it. Any notice sent is explicitly invitation-only. Your
                  friendship is mutually renewed once — and only once —{" "}
                  {record.friend_name} personally tells you they consent. Verbal
                  yes, dramatic text, or a signed napkin all count; silence does
                  not.
                </p>
                <div className="mt-3 flex flex-wrap gap-4">
                  <Link
                    href={`/verify/${record.application_number}`}
                    className="fro-link-underline inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.1em] text-[#E9E6DF] uppercase"
                  >
                    <ShieldCheck className="h-3.5 w-3.5 text-[#64C78B]" aria-hidden="true" />
                    VIEW PUBLIC REGISTRY ENTRY
                  </Link>
                  <Link
                    href="/tree"
                    className="fro-link-underline inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.1em] text-[#64C78B] uppercase"
                  >
                    <TreePine className="h-3.5 w-3.5" aria-hidden="true" />
                    SPOT YOUR NAME ON THE 3D TREE
                  </Link>
                </div>
              </div>
              <AnimatedStamp label="NO REFUNDS" tone="warning" tilt="right" size="sm" />
            </div>
          </ScrollReveal>
        </section>
      </main>

      <Footer />
    </div>
  );
}
