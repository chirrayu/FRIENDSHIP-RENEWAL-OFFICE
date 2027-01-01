import type { MembershipTier } from "./tiers";

export type RenewalApplicationStatus =
  | "approved"
  | "invited"
  | "mutually_renewed"
  | "declined";

export interface RenewalApplicationRecord {
  id: string;
  application_number: string;
  applicant_name: string;
  applicant_email: string;
  friend_name: string;
  friend_email: string | null;
  friendship_tier: MembershipTier;
  personal_message: string | null;
  status: RenewalApplicationStatus;
  created_at: string;
}

export interface PublicVerificationResult {
  found: boolean;
  application_number?: string;
  friendship_tier?: MembershipTier;
  status?: RenewalApplicationStatus;
  created_at?: string;
  valid_until?: string;
}

/**
 * Privacy-safe entry for the public 3D Friendship Christmas Tree.
 * Intentionally excludes emails, personal messages, and application numbers.
 */
export interface TreeApplicantEntry {
  id: string;
  name: string;
  tier: MembershipTier;
  createdAt: string;
}

export interface EmailDeliverySummary {
  status: "sent" | "not_configured" | "failed";
  detail: string;
}

export interface RenewalEmailDelivery {
  applicant: EmailDeliverySummary;
  friendInvite: EmailDeliverySummary | null;
}
