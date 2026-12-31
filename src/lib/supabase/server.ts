import { createClient } from "@supabase/supabase-js";
import {
  getSupabasePublicEnv,
  getSupabaseServerEnv,
  isSupabasePublicConfigured,
  isSupabaseServerConfigured,
} from "@/lib/env";

const DB_REQUEST_TIMEOUT_MS = 8_000;

/**
 * Adds a hard timeout to every Supabase request so a stalled database can never
 * hold a serverless function open until the platform kills it.
 */
function fetchWithTimeout(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  return fetch(input, {
    ...init,
    signal: AbortSignal.timeout(DB_REQUEST_TIMEOUT_MS),
  });
}

/**
 * Server-only Supabase admin client using SUPABASE_SERVICE_ROLE_KEY.
 * Never import or call this from client components.
 */
export function createSupabaseAdminClient() {
  if (!isSupabaseServerConfigured()) {
    return null;
  }
  const { url, serviceRoleKey } = getSupabaseServerEnv();
  return createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: {
      fetch: fetchWithTimeout,
    },
  });
}

/**
 * Lightweight server-side client using the anon (publishable) key for invoking
 * the privacy-safe `get_public_application_status` RPC. The RPC only returns
 * non-PII status metadata, and RLS blocks all direct table access.
 */
export function createSupabasePublicClient() {
  if (!isSupabasePublicConfigured()) {
    return null;
  }
  const { url, anonKey } = getSupabasePublicEnv();
  return createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: {
      fetch: fetchWithTimeout,
    },
  });
}
