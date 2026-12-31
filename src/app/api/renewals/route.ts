import { NextResponse } from "next/server";
import { createRenewalApplication } from "@/lib/data/applications";
import { addOneYear, formatOfficialDate } from "@/lib/dates";
import {
  sendApplicantConfirmationEmail,
  sendFriendInvitationEmail,
} from "@/lib/email";
import { getOwnerNotificationEmail, getSiteUrl } from "@/lib/env";
import { consumeDurableRateLimit } from "@/lib/security/durable-rate-limit";
import { OFFICE_OWNER_NAME } from "@/lib/owner";
import {
  generateApplicationNumber,
  signDeliveryToken,
  signReceiptToken,
} from "@/lib/security/signing";
import { evaluateSubmissionAbuse, getClientIp } from "@/lib/security/spam-guard";
import type { RenewalEmailDelivery } from "@/lib/types";
import { renewalApplicationSchema } from "@/lib/validations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Filing + two transactional emails should finish in a couple of seconds, but
// give slow upstreams room before the platform kills the function.
export const maxDuration = 30;

const MAX_BODY_BYTES = 16 * 1024;

/**
 * Public, account-free renewal submission handler (Form FRO-02).
 *
 * Order of operations:
 *   1. Parse JSON body
 *   2. Validate every field with Zod (shared schema with the client form)
 *   3. Spam / abuse protection (honeypot, dwell time, URL spam, rate limits)
 *   4. Persist to Supabase PostgreSQL via the server-only service role
 *   5. Send official confirmation email (and optional invitation-only friend notice)
 *   6. Return the private, signed success URL
 */
export async function POST(request: Request) {
  let raw: unknown;
  try {
    const contentType = request.headers.get("content-type") ?? "";
    if (!contentType.toLowerCase().includes("application/json")) {
      return NextResponse.json(
        { ok: false, message: "Applications must be submitted as JSON." },
        { status: 415 }
      );
    }
    const declaredLength = Number(request.headers.get("content-length") ?? "0");
    if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
      return NextResponse.json(
        { ok: false, message: "That paperwork is suspiciously heavy. Keep applications under 16 KB." },
        { status: 413 }
      );
    }
    // Read as text so chunked uploads without a Content-Length header are still
    // measured before parsing.
    const rawText = await request.text();
    if (new TextEncoder().encode(rawText).length > MAX_BODY_BYTES) {
      return NextResponse.json(
        { ok: false, message: "That paperwork is suspiciously heavy. Keep applications under 16 KB." },
        { status: 413 }
      );
    }
    raw = JSON.parse(rawText);
  } catch {
    return NextResponse.json(
      { ok: false, message: "The Bureau could not read that paperwork. Malformed request." },
      { status: 400 }
    );
  }

  const parsed = renewalApplicationSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors = parsed.error.flatten().fieldErrors;
    const firstMessage =
      Object.values(fieldErrors).flat().find(Boolean) ??
      "Some fields need attention before the Bureau can stamp this.";
    return NextResponse.json(
      { ok: false, message: firstMessage, fieldErrors },
      { status: 422 }
    );
  }

  const input = parsed.data;
  const rawObj = (raw ?? {}) as Record<string, unknown>;
  const honeypot = typeof rawObj.website === "string" ? rawObj.website : "";
  const formLoadedAt =
    typeof rawObj.formLoadedAt === "number" ? rawObj.formLoadedAt : undefined;

  const clientIp = getClientIp(request.headers);
  const abuse = evaluateSubmissionAbuse({
    ip: clientIp,
    email: input.applicantEmail,
    honeypot,
    formLoadedAt,
    personalMessage: input.personalMessage || undefined,
  });
  if (!abuse.ok) {
    return NextResponse.json(
      { ok: false, message: abuse.message, code: "ABUSE_GUARD" },
      { status: abuse.status }
    );
  }

  // Shared, serverless-safe rate limit. Falls back to the in-memory guard above
  // if the database RPC is unavailable (storage will then report 503 anyway).
  const durableLimit = await consumeDurableRateLimit({
    ip: clientIp,
    email: input.applicantEmail,
  });
  if (!durableLimit.allowed) {
    return NextResponse.json(
      {
        ok: false,
        message: `Compliance queue busy. Wait ${durableLimit.retryAfterSeconds}s before filing another application.`,
        code: "RATE_LIMITED",
      },
      { status: 429, headers: { "Retry-After": String(durableLimit.retryAfterSeconds) } }
    );
  }

  const applicationNumber = generateApplicationNumber();
  // The friend being renewed is fixed to Chirrayu Sharma and the notification
  // address comes from server-only config. Client-supplied values are ignored.
  const ownerNotificationEmail = getOwnerNotificationEmail();
  const saved = await createRenewalApplication(
    {
      ...input,
      friendName: OFFICE_OWNER_NAME,
      friendEmail: ownerNotificationEmail,
    },
    applicationNumber
  );
  if (!saved.ok || !saved.record) {
    return NextResponse.json(
      {
        ok: false,
        message:
          saved.message ??
          "The Bureau could not file your paperwork right now. Please try again.",
        code: "STORAGE_UNAVAILABLE",
      },
      { status: 503 }
    );
  }

  const record = saved.record;
  const createdAt = new Date(record.created_at);
  const validUntil = addOneYear(createdAt);
  const renewalDate = formatOfficialDate(createdAt);
  const validUntilDate = formatOfficialDate(validUntil);

  const siteUrl = getSiteUrl();
  const token = signReceiptToken(record.application_number);
  const receiptUrl = `${siteUrl}/success/${record.application_number}?token=${token}`;

  // The applicant certificate and the optional owner notice are independent;
  // dispatch them together so a slow Resend call does not double the wait.
  const [applicantEmail, friendInvite] = await Promise.all([
    sendApplicantConfirmationEmail({
      toEmail: record.applicant_email,
      applicationNumber: record.application_number,
      applicantName: record.applicant_name,
      friendName: record.friend_name,
      friendEmail: record.friend_email,
      friendshipTier: record.friendship_tier,
      personalMessage: record.personal_message,
      renewalDate,
      validUntilDate,
      receiptUrl,
    }),
    record.friend_email
      ? sendFriendInvitationEmail({
          toEmail: record.friend_email,
          applicationNumber: record.application_number,
          applicantName: record.applicant_name,
          friendName: record.friend_name,
          friendshipTier: record.friendship_tier,
          personalMessage: record.personal_message,
        })
      : Promise.resolve(null),
  ]);

  const emailDelivery: RenewalEmailDelivery = { applicant: applicantEmail, friendInvite };

  // Bind the delivery report to an HMAC so the success page can trust it.
  const inviteTokenStatus = friendInvite?.status ?? "none";
  const deliveryToken = signDeliveryToken(
    record.application_number,
    applicantEmail.status,
    inviteTokenStatus
  );
  const query = new URLSearchParams({
    token,
    email: applicantEmail.status,
    delivery: deliveryToken,
  });
  if (friendInvite) query.set("invite", friendInvite.status);
  const successPath = `/success/${record.application_number}?${query.toString()}`;

  return NextResponse.json(
    {
      ok: true,
      applicationNumber: record.application_number,
      successPath,
      emailDelivery,
    },
    { status: 201, headers: { "Cache-Control": "no-store" } }
  );
}

export function GET() {
  return NextResponse.json(
    { ok: false, message: "Method not allowed. Submit Form FRO-02 via POST." },
    { status: 405, headers: { Allow: "POST" } }
  );
}
