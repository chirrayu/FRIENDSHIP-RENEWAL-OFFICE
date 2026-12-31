/**
 * Safe environment variable helpers that gracefully handle unconfigured setups
 * without crashing server builds or exposing secret server-only keys.
 *
 * Public (browser-safe):
 *   NEXT_PUBLIC_SUPABASE_URL
 *   NEXT_PUBLIC_SUPABASE_ANON_KEY
 *   NEXT_PUBLIC_SITE_URL
 *
 * Server-only (never prefix with NEXT_PUBLIC_):
 *   SUPABASE_SERVICE_ROLE_KEY
 *   RESEND_API_KEY
 *   FRO_FROM_EMAIL
 *   FRO_SIGNING_SECRET
 *   FRO_OWNER_EMAIL  (Chirrayu Sharma's notification inbox, optional)
 */

function isNonPlaceholder(
  val: string | undefined,
  forbidden: string
): boolean {
  return Boolean(
    val &&
      val.trim().length > 0 &&
      !val.includes(forbidden) &&
      !val.toLowerCase().includes("your-")
  );
}

export function isSupabaseServerConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return Boolean(
    url &&
      url.startsWith("http") &&
      !url.includes("your-project-id") &&
      isNonPlaceholder(serviceKey, "your-supabase-service-role-key")
  );
}

export function isSupabasePublicConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return Boolean(
    url &&
      url.startsWith("http") &&
      !url.includes("your-project-id") &&
      isNonPlaceholder(anonKey, "your-supabase-anon-key")
  );
}

export function getSupabaseServerEnv(): {
  url: string;
  serviceRoleKey: string;
} {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceRoleKey) {
    throw new Error(
      "Supabase server environment variables are not configured. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY."
    );
  }
  return { url, serviceRoleKey };
}

export function getSupabasePublicEnv(): { url: string; anonKey: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !anonKey) {
    throw new Error(
      "Supabase public environment variables are not configured."
    );
  }
  return { url, anonKey };
}

function normalizeSiteUrl(raw: string | undefined): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    return parsed.toString().replace(/\/+$/, "");
  } catch {
    return null;
  }
}

function isLocalSiteUrl(url: string): boolean {
  const host = new URL(url).hostname;
  return host === "localhost" || host === "127.0.0.1" || host === "::1";
}

/**
 * Resolves the public base URL used in emails and registry links. Never lets a
 * leftover localhost NEXT_PUBLIC_SITE_URL leak into a Vercel deployment: when
 * running on Vercel with a local URL configured, it falls back to the
 * deployment's production URL instead.
 */
export function getSiteUrl(): string {
  const configured = normalizeSiteUrl(process.env.NEXT_PUBLIC_SITE_URL);
  const onVercel = Boolean(process.env.VERCEL);

  if (configured && !(onVercel && isLocalSiteUrl(configured))) {
    return configured;
  }

  const vercelProduction = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProduction) {
    return `https://${vercelProduction.replace(/^https?:\/\//i, "").replace(/\/+$/, "")}`;
  }

  const vercelDeployment = process.env.VERCEL_URL?.trim();
  if (vercelDeployment) {
    return `https://${vercelDeployment.replace(/^https?:\/\//i, "").replace(/\/+$/, "")}`;
  }

  return configured ?? "http://localhost:3000";
}

export function isEmailDeliveryConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

/**
 * Sender identity for Resend. Uses Resend's shared testing sender until a
 * verified domain is configured (e.g. "FRO <renewals@yourdomain.com>").
 */
export function getFromEmail(): string {
  return (
    process.env.FRO_FROM_EMAIL?.trim() ||
    "Friendship Renewal Office <onboarding@resend.dev>"
  );
}

/**
 * Notification inbox for Chirrayu Sharma, the only person this office handles
 * renewals for. When configured, Chirrayu receives an invitation-only notice
 * for each filed application. When unset or invalid, no automatic notice is
 * sent and the applicant is told to share the certificate directly.
 */
export function getOwnerNotificationEmail(): string | null {
  const raw = process.env.FRO_OWNER_EMAIL?.trim().toLowerCase();
  if (!raw || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw) || raw.length > 160) {
    return null;
  }
  return raw;
}

export function getSigningSecret(): string {
  const configured =
    process.env.FRO_SIGNING_SECRET?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (configured) return configured;
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "FRO_SIGNING_SECRET is not configured. Set it (or SUPABASE_SERVICE_ROLE_KEY) before serving production traffic."
    );
  }
  return "fro-local-dev-signing-secret";
}
