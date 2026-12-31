import { checkRateLimit } from "./rate-limit";

export interface SpamGuardInput {
  ip: string;
  email?: string;
  honeypot?: string;
  formLoadedAt?: number;
  personalMessage?: string;
}

export interface SpamGuardResult {
  ok: boolean;
  status: number;
  message?: string;
}

const MIN_HUMAN_FILL_MS = 1000;
const MAX_FORM_AGE_MS = 24 * 60 * 60 * 1000;

/**
 * Multi-layered anti-abuse guard combining:
 * 1. Honeypot trap for blind automated form posters
 * 2. Minimum form dwell time check (and stale-form rejection)
 * 3. Excessive URL spam detection
 * 4. IP + email sliding-window rate limits
 *
 * Note: the sliding-window store is per server instance. For multi-region
 * serverless deployments, front it with a shared store / edge firewall.
 */
export function evaluateSubmissionAbuse(input: SpamGuardInput): SpamGuardResult {
  if (input.honeypot && input.honeypot.trim().length > 0) {
    return {
      ok: false,
      status: 400,
      message: "Automated submission rejected by Bureau compliance filters.",
    };
  }

  if (typeof input.formLoadedAt === "number" && Number.isFinite(input.formLoadedAt)) {
    const elapsed = Date.now() - input.formLoadedAt;
    if (elapsed < MIN_HUMAN_FILL_MS) {
      return {
        ok: false,
        status: 400,
        message: "Whoa there, speedrunner. Take at least one human second to fill the form.",
      };
    }
    if (elapsed > MAX_FORM_AGE_MS) {
      return {
        ok: false,
        status: 400,
        message: "Your form session expired. Refresh the page and file again.",
      };
    }
  }

  if (input.personalMessage) {
    const urlMatches = input.personalMessage.match(/https?:\/\//gi);
    if (urlMatches && urlMatches.length > 2) {
      return {
        ok: false,
        status: 400,
        message: "Personal petition contains too many external links.",
      };
    }
  }

  const ipLimit = checkRateLimit(`apply:ip:${input.ip}`, 8, 10 * 60_000);
  if (!ipLimit.allowed) {
    return {
      ok: false,
      status: 429,
      message: `Compliance queue busy. Wait ${ipLimit.retryAfterSeconds}s before filing another application.`,
    };
  }

  if (input.email) {
    const emailLimit = checkRateLimit(
      `apply:email:${input.email.toLowerCase()}`,
      5,
      10 * 60_000
    );
    if (!emailLimit.allowed) {
      return {
        ok: false,
        status: 429,
        message: `Slow down, officer. Wait ${emailLimit.retryAfterSeconds}s before submitting again for this email.`,
      };
    }
  }

  return { ok: true, status: 200 };
}

/**
 * Extracts the best-effort client IP from proxy headers. Falls back to a shared
 * bucket so rate limiting still applies when headers are missing.
 */
export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return headers.get("x-real-ip")?.trim() || "unknown";
}
