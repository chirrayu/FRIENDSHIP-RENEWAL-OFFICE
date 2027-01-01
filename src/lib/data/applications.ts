import { createSupabaseAdminClient, createSupabasePublicClient } from "@/lib/supabase/server";
import { getTierConfig } from "@/lib/tiers";
import type {
  PublicVerificationResult,
  RenewalApplicationRecord,
  TreeApplicantEntry,
} from "@/lib/types";
import type { RenewalApplicationInput } from "@/lib/validations";

export interface CreateApplicationResult {
  ok: boolean;
  record?: RenewalApplicationRecord;
  message?: string;
}

/**
 * A validated public application plus the server-fixed friend being renewed
 * (Chirrayu Sharma) and the office's optional notification address. These two
 * values are always supplied by the server handler, never by the browser.
 */
export interface RenewalApplicationInsert extends RenewalApplicationInput {
  friendName: string;
  friendEmail?: string | null;
}

/**
 * Inserts a validated renewal application using the server-only service role.
 * The table has RLS enabled with no anon/authenticated policies, so this is the
 * only path that can write applicant data.
 */
export async function createRenewalApplication(
  input: RenewalApplicationInsert,
  applicationNumber: string
): Promise<CreateApplicationResult> {
  const supabase = createSupabaseAdminClient();
  if (!supabase) {
    return {
      ok: false,
      message:
        "The renewal registry is not connected yet. Configure NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY on the server, then apply supabase/migrations/0001_renewal_applications.sql.",
    };
  }

  const { data, error } = await supabase
    .from("renewal_applications")
    .insert({
      application_number: applicationNumber,
      applicant_name: input.applicantName,
      applicant_email: input.applicantEmail,
      friend_name: input.friendName,
      friend_email: input.friendEmail ? input.friendEmail : null,
      friendship_tier: input.friendshipTier,
      personal_message: input.personalMessage ? input.personalMessage : null,
      status: "approved",
    })
    .select("*")
    .single();

  if (error) {
    console.error("[FRO] Failed to save renewal application:", error.message);
    return {
      ok: false,
      message:
        "The Bureau could not file your paperwork right now. If this is a fresh Supabase project, make sure migration 0001_renewal_applications.sql has been applied.",
    };
  }

  return { ok: true, record: data as RenewalApplicationRecord };
}

/**
 * Loads a full application for the private success page. Callers must verify
 * the signed receipt token before rendering any of this data.
 */
export async function getApplicationByNumber(
  applicationNumber: string
): Promise<RenewalApplicationRecord | null> {
  const supabase = createSupabaseAdminClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("renewal_applications")
    .select("*")
    .eq("application_number", applicationNumber.trim().toUpperCase())
    .maybeSingle();

  if (error) {
    console.error("[FRO] Failed to load application:", error.message);
    return null;
  }

  return (data as RenewalApplicationRecord | null) ?? null;
}

export interface PublicStatusResult {
  ok: boolean;
  configured: boolean;
  result?: PublicVerificationResult;
  message?: string;
}

/**
 * Privacy-safe public lookup through the SECURITY DEFINER RPC. Returns only
 * application number, tier, status, and dates — never names, emails, or notes.
 */
export async function getPublicApplicationStatus(
  applicationNumber: string
): Promise<PublicStatusResult> {
  const supabase = createSupabasePublicClient();
  if (!supabase) {
    return { ok: false, configured: false };
  }

  const { data, error } = await supabase.rpc("get_public_application_status", {
    p_application_number: applicationNumber,
  });

  if (error) {
    console.error("[FRO] Public status RPC failed:", error.message);
    return {
      ok: false,
      configured: true,
      message: error.message,
    };
  }

  return {
    ok: true,
    configured: true,
    result: (data as PublicVerificationResult | null) ?? { found: false },
  };
}

export interface TreeApplicantsResult {
  ok: boolean;
  configured: boolean;
  entries: TreeApplicantEntry[];
  message?: string;
}

interface TreeApplicantRow {
  id: string;
  applicant_name: string | null;
  friendship_tier: string | null;
  created_at: string;
}

/**
 * Loads applicant names for the public 3D Friendship Christmas Tree.
 *
 * Strictly projects only `id`, `applicant_name`, `friendship_tier`, and
 * `created_at` so private fields (`personal_message`, `applicant_email`,
 * `friend_email`, and `application_number`) never leave the database.
 */
export async function getApplicantTreeEntries(): Promise<TreeApplicantsResult> {
  const supabase = createSupabaseAdminClient();
  if (!supabase) {
    return { ok: false, configured: false, entries: [] };
  }

  const { data, error } = await supabase
    .from("renewal_applications")
    .select("id, applicant_name, friendship_tier, created_at")
    .neq("status", "declined")
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) {
    console.error("[FRO] Failed to load tree applicant names:", error.message);
    return {
      ok: false,
      configured: true,
      entries: [],
      message: "Could not load the ornament registry right now.",
    };
  }

  const rows = (data as TreeApplicantRow[] | null) ?? [];
  const seen = new Set<string>();
  const entries: TreeApplicantEntry[] = [];

  for (const row of rows) {
    const trimmed = row.applicant_name?.trim() ?? "";
    if (!trimmed) continue;

    const dedupeKey = trimmed.toLowerCase();
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    entries.push({
      id: row.id,
      name: trimmed.slice(0, 80),
      tier: getTierConfig(row.friendship_tier).id,
      createdAt: row.created_at,
    });
  }

  return {
    ok: true,
    configured: true,
    entries,
  };
}
