import crypto from "crypto";
import { getSigningSecret } from "@/lib/env";

/**
 * Generates an official, collision-resistant FRO application / membership number.
 * Format: FRO-YYYY-XXXXXX (6 uppercase hex characters, e.g. FRO-2026-A1B2C3).
 */
export function generateApplicationNumber(): string {
  const year = new Date().getFullYear();
  const code = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `FRO-${year}-${code}`;
}

function hmacHex(payload: string): string {
  return crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("hex");
}

function safeEqualHex(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(a, "utf8"), Buffer.from(b, "utf8"));
  } catch {
    return false;
  }
}

/**
 * Signs a receipt token bound to an application number. Only someone holding
 * the emailed success link (with this token) can view the full certificate,
 * so applicant PII is never exposed on a guessable URL.
 */
export function signReceiptToken(applicationNumber: string): string {
  return hmacHex(`receipt:${applicationNumber.trim().toUpperCase()}`);
}

export function verifyReceiptToken(
  applicationNumber: string,
  candidate: string | null | undefined
): boolean {
  if (!candidate) return false;
  const expected = signReceiptToken(applicationNumber);
  return safeEqualHex(expected, candidate.trim().toLowerCase());
}

export type ReceiptDeliveryStatus = "sent" | "not_configured" | "failed";

/**
 * Signs the email delivery report shown on the private success page. This stops
 * anyone from editing ?email=sent / ?invite=sent in the URL to fabricate a
 * delivery status; an unsigned or mismatched report is ignored by the page.
 */
export function signDeliveryToken(
  applicationNumber: string,
  emailStatus: ReceiptDeliveryStatus,
  inviteStatus: ReceiptDeliveryStatus | "none"
): string {
  return hmacHex(
    `delivery:${applicationNumber.trim().toUpperCase()}:${emailStatus}:${inviteStatus}`
  );
}

export function verifyDeliveryToken(
  applicationNumber: string,
  emailStatus: string | null | undefined,
  inviteStatus: string | null | undefined,
  candidate: string | null | undefined
): boolean {
  if (!candidate || !emailStatus || !inviteStatus) return false;
  const expected = signDeliveryToken(
    applicationNumber,
    emailStatus.trim().toLowerCase() as ReceiptDeliveryStatus,
    inviteStatus.trim().toLowerCase() as ReceiptDeliveryStatus | "none"
  );
  return safeEqualHex(expected, candidate.trim().toLowerCase());
}

/**
 * Masks an email address (e.g. "ja***@example.com") for safe UI display.
 */
export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "***";
  const prefix = local.slice(0, 2);
  return `${prefix}***@${domain}`;
}
