import { z } from "zod";
import { MEMBERSHIP_TIERS } from "./tiers";

const NAME_PATTERN = /^[\p{L}\p{M}' .-]+$/u;

/**
 * Form FRO-02 — server-side validation for the public, account-free
 * friendship renewal application. Shared by the client form and the
 * server submission handler so both enforce identical rules.
 *
 * This office only handles renewals with Chirrayu Sharma, so the friend being
 * renewed is fixed server-side (see src/lib/owner.ts) and is NOT accepted from
 * the request body. Unknown keys such as `friendName` or `friendEmail` are
 * stripped by Zod.
 */
export const renewalApplicationSchema = z.object({
  applicantName: z
    .string()
    .trim()
    .min(2, "Enter your actual name (min 2 chars) so the Bureau knows who filed this.")
    .max(80, "Name cannot exceed 80 characters. Keep your titles reasonable.")
    .regex(
      NAME_PATTERN,
      "Names may only contain letters, spaces, apostrophes, hyphens and periods."
    ),
  applicantEmail: z
    .string()
    .trim()
    .toLowerCase()
    .email("That applicant email looks suspiciously imaginary.")
    .max(160, "Email address is too long."),
  friendshipTier: z.enum(MEMBERSHIP_TIERS, {
    errorMap: () => ({ message: "Select a valid clearance tier." }),
  }),
  personalMessage: z
    .string()
    .trim()
    .max(500, "Keep your chaos petition under 500 characters.")
    .optional()
    .or(z.literal("")),
  consentConfirmed: z.boolean().refine((val) => val === true, {
    message:
      "Check the box. No paperwork gets stamped without meme availability.",
  }),
  // Honeypot field: humans never see it, bots happily fill it in.
  website: z.string().max(120).optional().or(z.literal("")),
  // Client timestamp used for the minimum-fill-time bot check.
  formLoadedAt: z.number().finite().optional(),
});

export type RenewalApplicationInput = z.infer<typeof renewalApplicationSchema>;

export const verificationLookupSchema = z.object({
  applicationNumber: z
    .string()
    .trim()
    .regex(
      /^FRO-\d{4}-[A-Z0-9]{6}$/i,
      "Format must look like FRO-2026-A1B2C3."
    ),
});

export const applicationNumberSchema = z
  .string()
  .trim()
  .regex(/^FRO-\d{4}-[A-Z0-9]{6}$/i, "Invalid application number.");
