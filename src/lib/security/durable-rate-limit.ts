import { createSupabaseAdminClient } from "@/lib/supabase/server";

export interface DurableRateLimitInput {
  ip: string;
  email?: string;
}

export interface DurableRateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
  /** True when the shared database store answered the check. */
  enforced: boolean;
}

interface DurableRule {
  bucket: string;
  max: number;
  windowSeconds: number;
}

interface RateLimitRpcRow {
  allowed?: boolean;
  retry_after_seconds?: number;
}

/**
 * Serverless-safe sliding-window limiter backed by the `submission_rate_events`
 * table and the `consume_submission_rate_limit` RPC defined in migration 0001.
 *
 * The in-memory limiter in `spam-guard.ts` only protects a single server
 * instance, so this shared check is what actually holds the line across
 * serverless invocations. If Supabase is not configured or the RPC is missing
 * (for example, an older migration), this fails open and the in-memory limiter
 * still applies; the submission handler reports storage as unavailable anyway.
 */
export async function consumeDurableRateLimit(
  input: DurableRateLimitInput
): Promise<DurableRateLimitResult> {
  const supabase = createSupabaseAdminClient();
  if (!supabase) {
    return { allowed: true, retryAfterSeconds: 0, enforced: false };
  }

  const rules: DurableRule[] = [
    { bucket: `apply:ip:${input.ip}`, max: 8, windowSeconds: 10 * 60 },
  ];
  if (input.email) {
    rules.push({
      bucket: `apply:email:${input.email.toLowerCase()}`,
      max: 5,
      windowSeconds: 10 * 60,
    });
  }

  try {
    for (const rule of rules) {
      const { data, error } = await supabase.rpc("consume_submission_rate_limit", {
        p_bucket: rule.bucket,
        p_max: rule.max,
        p_window_seconds: rule.windowSeconds,
      });

      if (error) {
        console.warn(
          "[FRO] Durable rate limit RPC unavailable; using in-memory fallback:",
          error.message
        );
        return { allowed: true, retryAfterSeconds: 0, enforced: false };
      }

      const row = (data ?? null) as RateLimitRpcRow | null;
      if (row && row.allowed === false) {
        const retry = Number(row.retry_after_seconds);
        return {
          allowed: false,
          retryAfterSeconds:
            Number.isFinite(retry) && retry > 0 ? Math.ceil(retry) : 60,
          enforced: true,
        };
      }
    }

    return { allowed: true, retryAfterSeconds: 0, enforced: true };
  } catch (err) {
    console.warn(
      "[FRO] Durable rate limit check failed; using in-memory fallback:",
      err instanceof Error ? err.message : "unknown error"
    );
    return { allowed: true, retryAfterSeconds: 0, enforced: false };
  }
}
