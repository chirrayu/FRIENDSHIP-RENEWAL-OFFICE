-- Friendship Renewal Office (FRO) — Simplified Account-Free Schema
-- Run this migration in your Supabase SQL Editor or via Supabase CLI.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS public.renewal_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_number text NOT NULL UNIQUE,
  applicant_name text NOT NULL CHECK (char_length(trim(applicant_name)) BETWEEN 2 AND 80),
  applicant_email text NOT NULL CHECK (char_length(trim(applicant_email)) BETWEEN 3 AND 160),
  friend_name text NOT NULL CHECK (char_length(trim(friend_name)) BETWEEN 2 AND 80),
  friend_email text CHECK (friend_email IS NULL OR char_length(trim(friend_email)) BETWEEN 3 AND 160),
  friendship_tier text NOT NULL CHECK (
    friendship_tier IN (
      'Certified Bestie',
      'Professional Menace',
      'Emotional Support Human',
      'Lifetime Liability'
    )
  ),
  personal_message text CHECK (personal_message IS NULL OR char_length(personal_message) <= 500),
  status text NOT NULL DEFAULT 'approved' CHECK (
    status IN ('approved', 'invited', 'mutually_renewed', 'declined')
  ),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS renewal_applications_number_upper_idx
  ON public.renewal_applications (upper(application_number));

CREATE INDEX IF NOT EXISTS renewal_applications_created_idx
  ON public.renewal_applications (created_at DESC);

-- Strict privacy & abuse protection:
-- Enable RLS and grant ZERO direct table access to anon/authenticated clients.
-- There are deliberately NO RLS policies for anon or authenticated: every
-- direct select/insert/update/delete from the browser is denied.
-- All writes and private reads execute strictly through validated, rate-limited
-- server handlers using the server-only service role (which bypasses RLS).
ALTER TABLE public.renewal_applications ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.renewal_applications FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON TABLE public.renewal_applications TO service_role;

-- Privacy-safe public license check RPC:
-- Exposes ONLY non-PII status metadata (never names, emails, or personal messages).
CREATE OR REPLACE FUNCTION public.get_public_application_status(p_application_number text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row record;
BEGIN
  SELECT
    application_number,
    friendship_tier,
    status,
    created_at
  INTO v_row
  FROM public.renewal_applications
  WHERE upper(application_number) = upper(trim(COALESCE(p_application_number, '')))
  LIMIT 1;

  IF v_row.application_number IS NULL THEN
    RETURN jsonb_build_object('found', false);
  END IF;

  RETURN jsonb_build_object(
    'found', true,
    'application_number', v_row.application_number,
    'friendship_tier', v_row.friendship_tier,
    'status', v_row.status,
    'created_at', v_row.created_at,
    'valid_until', v_row.created_at + interval '1 year'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_public_application_status(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_application_status(text) TO anon, authenticated, service_role;

-- Serverless-safe rate limiting:
-- The submission handler calls consume_submission_rate_limit() before writing.
-- Events live in a private table with zero anon/authenticated access, so the
-- counters are shared across every server instance and cannot be reset by a
-- cold start or bypassed by hitting a different region.
CREATE TABLE IF NOT EXISTS public.submission_rate_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  bucket text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS submission_rate_events_bucket_time_idx
  ON public.submission_rate_events (bucket, created_at DESC);

CREATE INDEX IF NOT EXISTS submission_rate_events_created_idx
  ON public.submission_rate_events (created_at);

ALTER TABLE public.submission_rate_events ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.submission_rate_events FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.submission_rate_events TO service_role;

CREATE OR REPLACE FUNCTION public.consume_submission_rate_limit(
  p_bucket text,
  p_max integer,
  p_window_seconds integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now timestamptz := now();
  v_window interval;
  v_count integer;
  v_oldest timestamptz;
  v_retry integer;
BEGIN
  IF p_bucket IS NULL OR char_length(p_bucket) < 3 OR char_length(p_bucket) > 200 THEN
    RAISE EXCEPTION 'invalid rate limit bucket';
  END IF;

  IF p_max IS NULL OR p_max < 1 OR p_max > 1000
     OR p_window_seconds IS NULL OR p_window_seconds < 1 OR p_window_seconds > 86400 THEN
    RAISE EXCEPTION 'invalid rate limit rule';
  END IF;

  -- Serialize checks for the same bucket so concurrent requests cannot race
  -- past the limit.
  PERFORM pg_advisory_xact_lock(hashtextextended(p_bucket, 0));
  v_window := make_interval(secs => p_window_seconds);

  -- Prune expired rows so the table stays bounded.
  DELETE FROM public.submission_rate_events
  WHERE created_at <= v_now - interval '1 day';

  DELETE FROM public.submission_rate_events
  WHERE bucket = p_bucket AND created_at <= v_now - v_window;

  SELECT count(*), min(created_at)
  INTO v_count, v_oldest
  FROM public.submission_rate_events
  WHERE bucket = p_bucket AND created_at > v_now - v_window;

  IF v_count >= p_max THEN
    v_retry := GREATEST(
      1,
      CEIL(EXTRACT(EPOCH FROM (v_oldest + v_window - v_now)))::integer
    );
    RETURN jsonb_build_object(
      'allowed', false,
      'retry_after_seconds', v_retry
    );
  END IF;

  INSERT INTO public.submission_rate_events (bucket, created_at)
  VALUES (p_bucket, v_now);

  RETURN jsonb_build_object('allowed', true, 'retry_after_seconds', 0);
END;
$$;

REVOKE ALL ON FUNCTION public.consume_submission_rate_limit(text, integer, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.consume_submission_rate_limit(text, integer, integer) TO service_role;
