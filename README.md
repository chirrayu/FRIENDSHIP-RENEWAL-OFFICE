# Friendship Renewal Office™ (FRO)

> *"Because friendship apparently needs paperwork."*

FRO is a public, **account-free** friendship renewal website built as a one-person office for **Chirrayu Sharma**. Anyone can file the absurdly official `Form FRO-02` to apply to renew their friendship with Chirrayu. The application is saved in Supabase PostgreSQL, an official APPROVED certificate is emailed to the applicant via Resend, and the applicant lands on a private success page with an approval stamp and membership number.

The friend being renewed is **fixed to Chirrayu Sharma in server-side code** and cannot be changed from the browser. The site handles renewals with Chirrayu and nobody else.

There is **no registration, login, password, account verification, or personal dashboard**. That entire layer was removed.

---

## How It Works

1. A visitor opens `/renew`.
2. They complete Form FRO-02 (animated sections, interactive tier cards, live membership card preview). Section 02 shows **Chirrayu Sharma** as the only friend on file.
3. The browser posts JSON to `POST /api/renewals` (server-side handler).
4. The handler validates every field with Zod, runs honeypot / dwell-time / URL-spam checks, then consumes a shared, database-backed rate-limit slot (IP and applicant email) before inserting a row into `renewal_applications` using the server-only Supabase service role. Any client-supplied friend name or friend email is stripped/ignored; the handler always writes `friend_name = "Chirrayu Sharma"` and uses the server-only `FRO_OWNER_EMAIL` setting (or `null`) for `friend_email`.
5. Resend sends an official HTML certificate to the applicant containing FRO branding, membership number, applicant name, Chirrayu Sharma, tier, renewal date, 1-year validity, an APPROVED stamp, and a humorous government-style message.
6. If `FRO_OWNER_EMAIL` is configured, a **separate invitation-only notice** is sent to Chirrayu's notification inbox. It explicitly states that Chirrayu has **not** accepted and that mutual renewal requires Chirrayu's own explicit consent. The system never records or claims acceptance automatically.
7. The applicant is redirected to a private success page (`/success/[applicationNumber]?token=…&email=…&delivery=…`) with the animated APPROVED stamp, membership card, certificate particulars, and an honest email-delivery status. Both the receipt access and the delivery report are HMAC-signed, so editing query parameters neither unlocks the certificate nor fabricates a "sent" status.

---

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Public landing page (mascot, memes, tiers, countdown, notices) — renewal with Chirrayu Sharma |
| `/renew` | Dedicated renewal application page with live card preview |
| `/api/renewals` | `POST` server handler: Zod validation → abuse guard → Supabase insert → Resend emails |
| `/success/[applicationNumber]?token=…` | Private certificate receipt (HMAC-signed token, `noindex`) |
| `/verify` | Public certificate lookup form |
| `/verify/[applicationNumber]` | Privacy-safe public registry entry (tier, status, dates only) |

Legacy auth routes (`/login`, `/signup`, `/dashboard`, `/auth/*`, etc.) do not exist.

---

## Renewal Form Fields

- Applicant's full name
- Applicant's email address
- Friend being renewed: **Chirrayu Sharma** (read-only, fixed by the office)
- Friendship tier: `Certified Bestie`, `Professional Menace`, `Emotional Support Human`, `Lifetime Liability`
- Personal message *(optional, max 500 chars)*
- Consent checkbox
- Primary button: **"OFFICIALLY RENEW THIS NONSENSE ↗"**

The visitor is **not** asked for the friend's name or email. The friend's name is fixed in `src/lib/owner.ts`. If you want Chirrayu to receive an invitation-only email when someone files, set the optional server-only `FRO_OWNER_EMAIL` variable — it is never exposed to the browser and is not accepted from the request body.

---

## Tech Stack

- **Framework:** Next.js 15 (App Router, Route Handlers, Server Components)
- **Language:** TypeScript (strict)
- **Styling:** Tailwind CSS v4, local Space Grotesk & DM Mono fonts (`next/font/local`)
- **Database:** Supabase PostgreSQL with Row Level Security
- **Validation:** Zod (shared client + server schema) + React Hook Form
- **Email:** Resend REST API (`onboarding@resend.dev` until a verified domain exists)
- **Animation / UI:** Framer Motion, `canvas-confetti`, Lucide React

---

## Project Structure

```text
├── assets/                              # 13 preserved source PNG assets
├── ref/Untitled.png                     # Preserved visual reference
├── public/
│   ├── mascots/01_crown_sunglasses_cat.png
│   ├── memes/02..13_*.png               # 12 contextual memes
│   └── branding/Untitled.png            # Design reference (not rendered)
├── supabase/migrations/
│   └── 0001_renewal_applications.sql    # Table, constraints, RLS, public-status RPC
├── src/
│   ├── app/
│   │   ├── page.tsx                     # Landing page
│   │   ├── renew/page.tsx               # Renewal application page
│   │   ├── api/renewals/route.ts        # Server-side submission handler
│   │   ├── success/[applicationNumber]/ # Private certificate + APPROVED stamp
│   │   ├── verify/                      # Public registry lookup + [applicationNumber]
│   │   ├── layout.tsx, globals.css, error.tsx, global-error.tsx, not-found.tsx, template.tsx, robots.ts
│   ├── components/
│   │   ├── ApplicationForm.tsx          # Form FRO-02 + live preview
│   │   ├── MembershipCard.tsx, OfficialStamp.tsx, FROMascot.tsx, MemeReaction.tsx
│   │   ├── ExperienceProvider.tsx, CustomCursor.tsx, Navbar.tsx, Footer.tsx
│   │   └── motion/                      # MagneticButton, AnimatedStamp, TiltCard, etc.
│   └── lib/
│       ├── owner.ts                     # Single-person office config: Chirrayu Sharma
│       ├── data/applications.ts         # Server-only Supabase data access
│       ├── supabase/server.ts           # Admin (service role) + public (anon) clients
│       ├── security/                    # HMAC signing, durable + in-memory limiters, spam guard
│       ├── email.ts                     # Resend HTML certificate + invitation templates
│       ├── env.ts, validations.ts, tiers.ts, dates.ts, types.ts
└── tests/                               # Validation, security, email, route & architecture tests
```

---

## Environment Variables

See [`.env.example`](./.env.example). Copy it to `.env.local` and fill in values. Never commit `.env` or `.env.local`.

| Variable | Scope | Required | Notes |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Yes | Publishable/anon key; only used for the privacy-safe status RPC |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server only** | Yes | Used by `/api/renewals` and `/success` to read/write. Never expose or prefix with `NEXT_PUBLIC_` |
| `NEXT_PUBLIC_SITE_URL` | Public | Recommended | Base URL for email links (`http://localhost:3000` locally). On Vercel, a leftover `localhost` value is ignored in favor of the deployment's production URL |
| `FRO_SIGNING_SECRET` | **Server only** | Required in production | HMAC secret for private receipt tokens and signed delivery reports. Falls back to `SUPABASE_SERVICE_ROLE_KEY`; the hardcoded development fallback is refused when `NODE_ENV=production` |
| `RESEND_API_KEY` | **Server only** | Optional | When unset, applications save and the success page clearly shows a development-mode notice instead of claiming an email was sent |
| `FRO_FROM_EMAIL` | **Server only** | Optional | Defaults to `Friendship Renewal Office <onboarding@resend.dev>` for permitted testing. In production use a sender on a domain verified in Resend (e.g. `Friendship Renewal Office <renewals@yourdomain.com>`) |
| `FRO_OWNER_EMAIL` | **Server only** | Optional | Notification inbox for Chirrayu Sharma. When set to a valid address, each filing triggers an invitation-only notice to Chirrayu. Leave unset to send no automatic notice |

---

## Supabase Setup

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run `supabase/migrations/0001_renewal_applications.sql` (or `supabase db push` with the Supabase CLI).
3. Copy the project URL, publishable key, and service role key into your environment variables.

### Database Schema — `renewal_applications`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` | PK, `gen_random_uuid()` |
| `application_number` | `text` | Unique, format `FRO-YYYY-XXXXXX` |
| `applicant_name` | `text` | 2–80 chars |
| `applicant_email` | `text` | 3–160 chars |
| `friend_name` | `text` | 2–80 chars; always written server-side as `Chirrayu Sharma` |
| `friend_email` | `text` nullable | Server-only notification address from `FRO_OWNER_EMAIL`, or `null`; never collected from the browser |
| `friendship_tier` | `text` | One of the 4 tiers |
| `personal_message` | `text` nullable | ≤ 500 chars |
| `status` | `text` | `approved` (default), `invited`, `mutually_renewed`, `declined` |
| `created_at` | `timestamptz` | Default `now()` |

The same migration also creates the private `submission_rate_events` table and the `consume_submission_rate_limit(bucket, max, window_seconds)` RPC used by the shared rate limiter.

### Security Model

- **RLS enabled, zero anon/authenticated policies:** all direct access to `renewal_applications` and `submission_rate_events` is revoked. Only server handlers using the service role key can insert or read full rows.
- **Fixed friend identity:** `friendName` is never accepted from the request body; `POST /api/renewals` always writes `Chirrayu Sharma`. `friendEmail` is read only from server-side `FRO_OWNER_EMAIL`.
- **Privacy-safe public lookup:** `get_public_application_status(text)` is a `SECURITY DEFINER` RPC that returns only `found`, `application_number`, `friendship_tier`, `status`, `created_at`, and `valid_until` — never names, emails, or personal messages. `EXECUTE` is limited to `anon`, `authenticated`, and `service_role`.
- **Private receipts:** success-page URLs require an HMAC-SHA256 token derived from the application number (`FRO_SIGNING_SECRET`). Without it the page reveals nothing. The page is `force-dynamic`, `noindex`, and never cached.
- **Signed delivery report:** `?email=…&invite=…` statuses are only trusted when accompanied by a valid HMAC `delivery` token from the API, so a visitor cannot edit the URL to claim an email was sent. A bare receipt link (from an email) shows no delivery banner.
- **Server-side validation:** all fields are checked with Zod in `POST /api/renewals`; malformed or unknown-shape requests are rejected or stripped. Request bodies over 16 KB are rejected with `413` (checked after reading, so chunked uploads are covered too).
- **Abuse protection:** hidden honeypot field, minimum form dwell time, excessive-URL check, and per-IP (8 / 10 min) + per-email (5 / 10 min) sliding-window limits. In production the counters live in Supabase via `consume_submission_rate_limit` (advisory-locked, shared across all serverless instances); an in-memory limiter still runs on each instance as a fast pre-check and as fallback if the RPC is missing.
- **Upstream timeouts:** Supabase requests time out after 8 s and Resend requests after 10 s; the handler declares `maxDuration = 30`. Applicant and owner emails are dispatched in parallel so a slow Resend call doesn't double the wait.
- **Security headers:** `next.config.ts` sets `X-Content-Type-Options`, `X-Frame-Options`, `Content-Security-Policy: frame-ancestors 'none'`, `Referrer-Policy`, `Permissions-Policy`, and `Strict-Transport-Security`; `poweredByHeader` is disabled. `robots.ts` keeps `/api/` and `/success/` out of crawlers, and the success page also sends `noindex`.
- **No leaked secrets:** `RESEND_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `FRO_OWNER_EMAIL`, and `FRO_SIGNING_SECRET` are only read in server code. No `NEXT_PUBLIC_` secret variables exist.
- **No automatic friend consent:** any notice sent to `FRO_OWNER_EMAIL` is strictly invitation-only and says so; the public record states that approval confirms the applicant's filing, not Chirrayu's acceptance.
- **Production signing guard:** `getSigningSecret()` refuses to fall back to the hardcoded development secret when `NODE_ENV=production`; set `FRO_SIGNING_SECRET` (or rely on `SUPABASE_SERVICE_ROLE_KEY`).

### Email Delivery Notes

- With `RESEND_API_KEY` set, the applicant confirmation is sent from `FRO_FROM_EMAIL` (default `onboarding@resend.dev`).
- If `FRO_OWNER_EMAIL` is set, an invitation-only notice is also sent there. It never claims Chirrayu accepted and contains no acceptance link.
- Resend's `onboarding@resend.dev` sender can only deliver to the Resend account owner's email until you verify a domain. For real production traffic (including a separately hosted `FRO_OWNER_EMAIL`), verify a domain in Resend and set `FRO_FROM_EMAIL` to an address on that domain, e.g. `Friendship Renewal Office <renewals@yourdomain.com>`.
- If Resend rejects a send, the application stays saved; the success page reports that the email was not delivered, and the API logs the Resend error server-side.
- If `RESEND_API_KEY` is missing, no email is attempted and the success page clearly says so.

---

## Local Development

```bash
npm install
cp .env.example .env.local   # then fill in values
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Checks

```bash
npm run test       # Validation, security, email template, route & architecture tests
npm run typecheck  # TypeScript strict check
npm run lint       # ESLint
npm run build      # Production build
```

---

## Deployment (Vercel)

### Production checklist

1. **Apply the database migration** to the production Supabase project: run `supabase/migrations/0001_renewal_applications.sql` in the SQL Editor (or `supabase db push`). This creates `renewal_applications`, `submission_rate_events`, `get_public_application_status`, and `consume_submission_rate_limit`. Until it is applied, `POST /api/renewals` returns `503` with a clear migration message.
2. **Set environment variables** in the hosting project (never commit them):
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (server-only)
   - `FRO_SIGNING_SECRET` (server-only; long random string, e.g. `openssl rand -hex 32`)
   - `NEXT_PUBLIC_SITE_URL` (your public `https://…` URL)
   - `RESEND_API_KEY` (server-only) and `FRO_FROM_EMAIL` using a **Resend-verified domain** sender
   - `FRO_OWNER_EMAIL` (server-only, optional) if Chirrayu should receive invitation-only notices
3. **Verify the email sender domain** in Resend. `onboarding@resend.dev` only reaches the Resend account owner; use a sender on your verified domain for all applicants.
4. **Deploy** (`npm run build` must pass locally or in CI first).
5. **Smoke-test the deployed site:** `GET /`, `/renew`, `/verify`, submit one real application, confirm the applicant email arrives, open the private success link, and look up the application number on `/verify/[number]`. Confirm the public lookup does **not** show names, emails, or the personal message.

### Vercel notes

1. Push the repository to GitHub/GitLab and import it into Vercel.
2. Add the environment variables from `.env.example` in **Project Settings → Environment Variables** (`SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `FRO_SIGNING_SECRET`, `FRO_OWNER_EMAIL`, and `FRO_FROM_EMAIL` should be server-side only).
3. Set `NEXT_PUBLIC_SITE_URL` to your production URL so email links point to the right domain. If it is missing (or left as `localhost`) on Vercel, `getSiteUrl()` falls back to `VERCEL_PROJECT_PRODUCTION_URL`, then `VERCEL_URL`, so email links still resolve.
4. `POST /api/renewals` exports `maxDuration = 30`; no extra Vercel configuration is required.
5. Re-run the production checklist above whenever the database schema or environment changes.
#   F R I E N D S H I P - R E N E W A L - O F F I C E  
 