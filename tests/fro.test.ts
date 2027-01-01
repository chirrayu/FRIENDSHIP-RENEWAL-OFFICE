import fs from "fs";
import path from "path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ALL_PUBLIC_ASSET_PATHS, FRO_ASSETS } from "../src/lib/assets";
import {
  buildApplicantConfirmationHtml,
  buildFriendInvitationHtml,
} from "../src/lib/email";
import { getSiteUrl } from "../src/lib/env";
import { OFFICE_OWNER_NAME } from "../src/lib/owner";
import { checkRateLimit, resetRateLimitForTests } from "../src/lib/security/rate-limit";
import {
  generateApplicationNumber,
  maskEmail,
  signDeliveryToken,
  signReceiptToken,
  verifyDeliveryToken,
  verifyReceiptToken,
} from "../src/lib/security/signing";
import { evaluateSubmissionAbuse } from "../src/lib/security/spam-guard";
import { isSoundEnabledStored } from "../src/lib/sound";
import { getTierConfig, MEMBERSHIP_TIERS } from "../src/lib/tiers";
import {
  applicationNumberSchema,
  renewalApplicationSchema,
  verificationLookupSchema,
} from "../src/lib/validations";

const ROOT = process.cwd();

function collectSourceFiles(dir: string): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectSourceFiles(full));
    } else if (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")) {
      files.push(full);
    }
  }
  return files;
}

describe("Public & source asset integrity", () => {
  it("preserves all 13 source PNG assets and ref/Untitled.png untouched", () => {
    const sourceAssetsDir = path.join(ROOT, "assets");
    const pngs = fs
      .readdirSync(sourceAssetsDir)
      .filter((f) => f.endsWith(".png"));
    expect(pngs).toHaveLength(13);
    expect(fs.existsSync(path.join(ROOT, "ref", "Untitled.png"))).toBe(true);
  });

  it("ensures every registered public asset path resolves to a non-empty file", () => {
    expect(ALL_PUBLIC_ASSET_PATHS).toHaveLength(14);
    for (const webPath of ALL_PUBLIC_ASSET_PATHS) {
      const diskPath = path.join(ROOT, "public", webPath.replace(/^\/+/, ""));
      expect(fs.existsSync(diskPath), `Missing ${diskPath}`).toBe(true);
      expect(fs.statSync(diskPath).size).toBeGreaterThan(1024);
    }
  });

  it("keeps the mascot in /mascots, 12 memes in /memes, and all 13 assets integrated in the UI", () => {
    expect(FRO_ASSETS.crown_cat.src).toBe(
      "/mascots/01_crown_sunglasses_cat.png"
    );

    const memeFiles = fs
      .readdirSync(path.join(ROOT, "public", "memes"))
      .filter((f) => f.endsWith(".png"));
    expect(memeFiles).toHaveLength(12);

    const uiFiles = [
      ...collectSourceFiles(path.join(ROOT, "src", "app")),
      ...collectSourceFiles(path.join(ROOT, "src", "components")),
    ];
    const combinedUiCode = uiFiles
      .map((f) => fs.readFileSync(f, "utf8"))
      .join("\n");

    expect(combinedUiCode).not.toContain("/branding/Untitled.png");
    expect(combinedUiCode).toContain("FROMascot");

    for (const key of Object.keys(FRO_ASSETS)) {
      if (key === "crown_cat") continue;
      expect(combinedUiCode, `Unused meme key: ${key}`).toContain(key);
    }
  });
});

describe("Security: application numbers, receipt tokens & rate limiting", () => {
  it("generates official FRO-YYYY-XXXXXX application numbers", () => {
    const first = generateApplicationNumber();
    const second = generateApplicationNumber();
    expect(first).toMatch(/^FRO-\d{4}-[A-F0-9]{6}$/);
    expect(applicationNumberSchema.safeParse(first).success).toBe(true);
    expect(first).not.toBe(second);
  });

  it("signs and verifies private receipt tokens and rejects tampering", () => {
    const number = "FRO-2026-A1B2C3";
    const token = signReceiptToken(number);
    expect(token).toMatch(/^[a-f0-9]{64}$/);
    expect(signReceiptToken(number.toLowerCase())).toBe(token);
    expect(verifyReceiptToken(number, token)).toBe(true);
    expect(verifyReceiptToken(number, `${token.slice(0, -1)}0`)).toBe(false);
    expect(verifyReceiptToken("FRO-2026-ZZZZZZ", token)).toBe(false);
    expect(verifyReceiptToken(number, null)).toBe(false);
  });

  it("signs delivery reports and rejects tampered statuses or wrong application numbers", () => {
    const number = "FRO-2026-A1B2C3";
    const token = signDeliveryToken(number, "sent", "none");
    expect(token).toMatch(/^[a-f0-9]{64}$/);
    expect(verifyDeliveryToken(number, "sent", "none", token)).toBe(true);
    expect(verifyDeliveryToken(number.toLowerCase(), "SENT", "none", token)).toBe(true);

    // Changing any part of the report or replaying it for another filing fails.
    expect(verifyDeliveryToken(number, "failed", "none", token)).toBe(false);
    expect(verifyDeliveryToken(number, "sent", "sent", token)).toBe(false);
    expect(verifyDeliveryToken("FRO-2026-ZZZZZZ", "sent", "none", token)).toBe(false);
    expect(verifyDeliveryToken(number, "sent", "none", `${token.slice(0, -1)}0`)).toBe(false);
    expect(verifyDeliveryToken(number, "sent", "none", null)).toBe(false);

    const withInvite = signDeliveryToken(number, "sent", "failed");
    expect(verifyDeliveryToken(number, "sent", "failed", withInvite)).toBe(true);
    expect(verifyDeliveryToken(number, "sent", "sent", withInvite)).toBe(false);
  });

  it("masks email addresses for safe display", () => {
    expect(maskEmail("jamie@example.com")).toBe("ja***@example.com");
    expect(maskEmail("not-an-email")).toBe("***");
  });

  it("rate limits after the configured maximum within the window", () => {
    resetRateLimitForTests();
    const key = "test:user-1";
    expect(checkRateLimit(key, 3, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 3, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 3, 60_000).allowed).toBe(true);
    const blocked = checkRateLimit(key, 3, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThanOrEqual(1);
  });
});

describe("Production site URL resolution", () => {
  const KEYS = [
    "NEXT_PUBLIC_SITE_URL",
    "VERCEL",
    "VERCEL_PROJECT_PRODUCTION_URL",
    "VERCEL_URL",
  ] as const;
  const original: Record<string, string | undefined> = {};

  beforeEach(() => {
    for (const key of KEYS) {
      original[key] = process.env[key];
      delete process.env[key];
    }
  });

  afterEach(() => {
    for (const key of KEYS) {
      if (original[key] === undefined) delete process.env[key];
      else process.env[key] = original[key];
    }
  });

  it("uses and normalizes an explicitly configured URL", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://fro.example.com///";
    expect(getSiteUrl()).toBe("https://fro.example.com");
  });

  it("never lets a leftover localhost URL leak into a Vercel deployment", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "http://localhost:3000";
    process.env.VERCEL = "1";
    process.env.VERCEL_PROJECT_PRODUCTION_URL = "friendship-renew.vercel.app";
    expect(getSiteUrl()).toBe("https://friendship-renew.vercel.app");

    delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
    process.env.VERCEL_URL = "friendship-renew-abc123.vercel.app";
    expect(getSiteUrl()).toBe("https://friendship-renew-abc123.vercel.app");
  });

  it("keeps localhost for local development and ignores malformed URLs", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "http://localhost:3000";
    expect(getSiteUrl()).toBe("http://localhost:3000");

    process.env.NEXT_PUBLIC_SITE_URL = "not a url";
    expect(getSiteUrl()).toBe("http://localhost:3000");

    process.env.NEXT_PUBLIC_SITE_URL = "javascript:alert(1)";
    expect(getSiteUrl()).toBe("http://localhost:3000");
  });
});

describe("Spam & abuse guard", () => {
  beforeEach(() => {
    resetRateLimitForTests();
  });

  it("rejects honeypot fills, speedrunners, stale forms, and link spam", () => {
    expect(
      evaluateSubmissionAbuse({ ip: "1.1.1.1", honeypot: "https://spam.example" })
        .ok
    ).toBe(false);

    expect(
      evaluateSubmissionAbuse({
        ip: "1.1.1.2",
        formLoadedAt: Date.now() - 200,
      }).ok
    ).toBe(false);

    expect(
      evaluateSubmissionAbuse({
        ip: "1.1.1.3",
        formLoadedAt: Date.now() - 48 * 60 * 60 * 1000,
      }).ok
    ).toBe(false);

    expect(
      evaluateSubmissionAbuse({
        ip: "1.1.1.4",
        personalMessage: "https://a.test https://b.test https://c.test",
      }).ok
    ).toBe(false);
  });

  it("allows a normal human submission with a little dwell time", () => {
    const result = evaluateSubmissionAbuse({
      ip: "2.2.2.2",
      email: "alex@example.com",
      honeypot: "",
      formLoadedAt: Date.now() - 4000,
      personalMessage: "Another year of bad decisions? Check yes.",
    });
    expect(result.ok).toBe(true);
  });

  it("blocks repeated submissions from the same IP", () => {
    const base = {
      ip: "3.3.3.3",
      honeypot: "",
      formLoadedAt: Date.now() - 4000,
    };
    for (let i = 0; i < 8; i += 1) {
      expect(evaluateSubmissionAbuse(base).ok).toBe(true);
    }
    const blocked = evaluateSubmissionAbuse(base);
    expect(blocked.ok).toBe(false);
    expect(blocked.status).toBe(429);
  });
});

describe("Validation schemas (Form FRO-02)", () => {
  const validInput = {
    applicantName: "Alex Menace",
    applicantEmail: "Alex@Example.com",
    friendshipTier: "Professional Menace" as const,
    personalMessage: "Another year of bad decisions? Check yes.",
    consentConfirmed: true,
    website: "",
  };

  it("accepts a complete valid application, normalizes the email, and strips client-supplied friend fields", () => {
    const parsed = renewalApplicationSchema.safeParse({
      ...validInput,
      friendName: "Someone Else",
      friendEmail: "someone@example.com",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.applicantEmail).toBe("alex@example.com");
      expect(parsed.data).not.toHaveProperty("friendName");
      expect(parsed.data).not.toHaveProperty("friendEmail");
    }
  });

  it("allows an omitted or empty optional personal message", () => {
    expect(renewalApplicationSchema.safeParse(validInput).success).toBe(true);
    expect(
      renewalApplicationSchema.safeParse({
        ...validInput,
        personalMessage: "",
      }).success
    ).toBe(true);
  });

  it("rejects missing consent, bad emails, invalid tiers, and oversized or unsafe text", () => {
    expect(
      renewalApplicationSchema.safeParse({ ...validInput, consentConfirmed: false })
        .success
    ).toBe(false);
    expect(
      renewalApplicationSchema.safeParse({ ...validInput, applicantEmail: "nope" })
        .success
    ).toBe(false);
    expect(
      renewalApplicationSchema.safeParse({
        ...validInput,
        friendshipTier: "Supreme Overlord",
      }).success
    ).toBe(false);
    expect(
      renewalApplicationSchema.safeParse({
        ...validInput,
        personalMessage: "x".repeat(501),
      }).success
    ).toBe(false);
    expect(
      renewalApplicationSchema.safeParse({
        ...validInput,
        applicantName: "<script>alert(1)</script>",
      }).success
    ).toBe(false);
  });

  it("validates FRO certificate numbers for public verification", () => {
    expect(
      verificationLookupSchema.safeParse({ applicationNumber: "FRO-2026-A1B2C3" })
        .success
    ).toBe(true);
    expect(
      verificationLookupSchema.safeParse({ applicationNumber: "fro-2026-a1b2c3" })
        .success
    ).toBe(true);
    expect(
      verificationLookupSchema.safeParse({ applicationNumber: "FRI-2026-A1B2C3" })
        .success
    ).toBe(false);
    expect(
      verificationLookupSchema.safeParse({ applicationNumber: "BAD-ID" }).success
    ).toBe(false);
  });

  it("exposes all four friendship tiers", () => {
    expect(MEMBERSHIP_TIERS).toEqual([
      "Certified Bestie",
      "Professional Menace",
      "Emotional Support Human",
      "Lifetime Liability",
    ]);
    for (const tier of MEMBERSHIP_TIERS) {
      expect(getTierConfig(tier).id).toBe(tier);
    }
  });
});

describe("Email templates", () => {
  const baseInput = {
    toEmail: "alex@example.com",
    applicationNumber: "FRO-2026-A1B2C3",
    applicantName: "Alex <Menace>",
    friendName: "Chirrayu Sharma",
    friendEmail: "owner@example.com",
    friendshipTier: "Certified Bestie" as const,
    personalMessage: "You are stuck with me <3",
    renewalDate: "December 31, 2026",
    validUntilDate: "December 31, 2027",
    receiptUrl: "https://fro.example/success/FRO-2026-A1B2C3?token=abc",
  };

  it("builds the official applicant certificate with every required detail and escaped HTML", () => {
    const html = buildApplicantConfirmationHtml(baseInput);

    expect(html).toContain("FRIENDSHIP RENEWAL OFFICE");
    expect(html).toContain("OFFICE OF CHIRRAYU SHARMA");
    expect(html).toContain("APPROVED");
    expect(html).toContain("FRO-2026-A1B2C3");
    expect(html).toContain("Alex &lt;Menace&gt;");
    expect(html).toContain("Chirrayu Sharma");
    expect(html).toContain("Friend Being Renewed");
    expect(html).toContain("Certified Bestie");
    expect(html).toContain("December 31, 2026");
    expect(html).toContain("1 year (valid until December 31, 2027)");
    expect(html).toContain("You are stuck with me &lt;3");
    expect(html).toContain("https://fro.example/success/FRO-2026-A1B2C3?token=abc");
    expect(html).toContain("FRIEND CONSENT STATUS");
    expect(html).toContain("AWAITING EXPLICIT CONSENT");
    expect(html).not.toContain("<Menace>");
    expect(html).not.toContain("<script");
  });

  it("does not claim Chirrayu accepted and states invitation-only framing", () => {
    const html = buildApplicantConfirmationHtml({ ...baseInput, friendEmail: null });
    expect(html).toContain("NOT NOTIFIED BY EMAIL");
    expect(html).toContain("No automatic notice was sent to Chirrayu Sharma");
    expect(html).toContain("Forward this certificate to Chirrayu");
    expect(html).not.toContain("An invitation-only notice was sent");
    expect(html).not.toMatch(/Chirrayu has accepted/i);

    const invite = buildFriendInvitationHtml({
      toEmail: "owner@example.com",
      applicationNumber: "FRO-2026-A1B2C3",
      applicantName: "Alex Menace",
      friendName: "Chirrayu Sharma",
      friendshipTier: "Certified Bestie",
      personalMessage: "Sign the thing.",
    });
    expect(invite).toContain("INVITATION NOTICE");
    expect(invite).toContain("NOT A RENEWAL CONFIRMATION");
    expect(invite).toContain("PENDING CONSENT");
    expect(invite).toContain("Hey <strong>Chirrayu</strong>");
    expect(invite).toContain("Chirrayu Sharma");
    expect(invite).toContain("You have not accepted anything");
    expect(invite).toContain("explicitly tell");
    expect(invite).not.toContain("APPROVED");
    expect(invite).not.toContain("FRIENDSHIP RENEWED");
  });
});

describe("Account-free architecture guards", () => {
  const sourceFiles = collectSourceFiles(path.join(ROOT, "src"));
  const sourceText = sourceFiles
    .map((f) => fs.readFileSync(f, "utf8"))
    .join("\n");

  it("has no login, signup, auth callback, dashboard, or account routes", () => {
    const obsoleteDirs = [
      "src/app/login",
      "src/app/signup",
      "src/app/dashboard",
      "src/app/auth",
      "src/app/forgot-password",
      "src/app/reset-password",
      "src/app/invite",
      "src/app/renewal",
    ];
    for (const dir of obsoleteDirs) {
      expect(fs.existsSync(path.join(ROOT, dir)), `Obsolete route exists: ${dir}`).toBe(
        false
      );
    }

    for (const legacyRef of [
      "/dashboard",
      "/login",
      "/signup",
      "getAuthenticatedContext",
      "submitRenewalApplicationAction",
      "signupSchema",
      "isAuthenticated",
      "auth/callback",
      "SIGN IN",
      "MY FILE",
    ]) {
      expect(sourceText, `Legacy auth reference still present: ${legacyRef}`).not.toContain(
        legacyRef
      );
    }
  });

  it("routes exist for the public renewal workflow", () => {
    const requiredRoutes = [
      "src/app/page.tsx",
      "src/app/renew/page.tsx",
      "src/app/api/renewals/route.ts",
      "src/app/success/[applicationNumber]/page.tsx",
      "src/app/verify/page.tsx",
      "src/app/verify/[applicationNumber]/page.tsx",
      "src/app/tree/page.tsx",
      "supabase/migrations/0001_renewal_applications.sql",
    ];
    for (const rel of requiredRoutes) {
      expect(fs.existsSync(path.join(ROOT, rel)), `Missing ${rel}`).toBe(true);
    }
  });

  it("exposes only names (never personal messages or emails) on the 3D Christmas tree feature", () => {
    const dataLayer = fs.readFileSync(
      path.join(ROOT, "src/lib/data/applications.ts"),
      "utf8"
    );
    const treeFnStart = dataLayer.indexOf("export async function getApplicantTreeEntries");
    expect(treeFnStart).toBeGreaterThan(-1);
    const treeFnBody = dataLayer.slice(treeFnStart);

    expect(treeFnBody).toContain(
      '.select("id, applicant_name, friendship_tier, created_at")'
    );
    expect(treeFnBody).not.toContain('.select("*")');
    expect(treeFnBody).not.toContain("row.personal_message");
    expect(treeFnBody).not.toContain("row.applicant_email");
    expect(treeFnBody).not.toContain("row.application_number");

    const treeCanvas = fs.readFileSync(
      path.join(ROOT, "src/components/tree/ChristmasTreeCanvas.tsx"),
      "utf8"
    );
    const treeExperience = fs.readFileSync(
      path.join(ROOT, "src/components/tree/ChristmasTreeExperience.tsx"),
      "utf8"
    );
    expect(treeCanvas).not.toContain("personal_message");
    expect(treeCanvas).not.toContain("personalMessage");
    expect(treeExperience).not.toContain("personal_message");
    expect(treeExperience).not.toContain("personalMessage");
  });

  it("supports downloadable PDF Friendship ID cards without exposing private data on public verify", () => {
    const pdfLib = fs.readFileSync(
      path.join(ROOT, "src/lib/pdf/friendship-card-pdf.ts"),
      "utf8"
    );
    expect(pdfLib).toContain('await import("jspdf")');
    expect(pdfLib).toContain("downloadFriendshipCardPdf");

    const membershipCard = fs.readFileSync(
      path.join(ROOT, "src/components/MembershipCard.tsx"),
      "utf8"
    );
    expect(membershipCard).toContain("DownloadCardPdfButton");

    const verifyDetail = fs.readFileSync(
      path.join(ROOT, "src/app/verify/[applicationNumber]/page.tsx"),
      "utf8"
    );
    expect(verifyDetail).toContain("DownloadCardPdfButton");
    expect(verifyDetail).toContain("isPublicExtract: true");
    expect(verifyDetail).toContain("REDACTED IN PUBLIC RECORD");
  });

  it("uses server-side validation, spam guard and a server-only Supabase client in the submission handler", () => {
    const route = fs.readFileSync(
      path.join(ROOT, "src/app/api/renewals/route.ts"),
      "utf8"
    );
    expect(route).toContain("renewalApplicationSchema.safeParse");
    expect(route).toContain("evaluateSubmissionAbuse");
    expect(route).toContain("createRenewalApplication");
    expect(route).toContain("sendApplicantConfirmationEmail");

    const form = fs.readFileSync(
      path.join(ROOT, "src/components/ApplicationForm.tsx"),
      "utf8"
    );
    expect(form).toContain("OFFICIALLY RENEW THIS NONSENSE");
    expect(form).toContain('fetch("/api/renewals"');
    expect(form).not.toContain("supabase");
  });

  it("fixes the friend being renewed to Chirrayu Sharma on the server and in the form", () => {
    expect(OFFICE_OWNER_NAME).toBe("Chirrayu Sharma");

    const owner = fs.readFileSync(path.join(ROOT, "src/lib/owner.ts"), "utf8");
    expect(owner).toContain('OFFICE_OWNER_NAME = "Chirrayu Sharma"');

    const route = fs.readFileSync(
      path.join(ROOT, "src/app/api/renewals/route.ts"),
      "utf8"
    );
    expect(route).toContain("friendName: OFFICE_OWNER_NAME");
    expect(route).toContain("getOwnerNotificationEmail()");

    const form = fs.readFileSync(
      path.join(ROOT, "src/components/ApplicationForm.tsx"),
      "utf8"
    );
    expect(form).toContain("OFFICE_OWNER_NAME");
    expect(form).not.toContain('register("friendName")');
    expect(form).not.toContain('register("friendEmail")');
  });

  it("never imports server-only secrets into client components", () => {
    const clientFiles = sourceFiles.filter((f) =>
      fs.readFileSync(f, "utf8").startsWith('"use client"')
    );
    for (const file of clientFiles) {
      const code = fs.readFileSync(file, "utf8");
      expect(code, `Client imports server Supabase client: ${file}`).not.toContain(
        "@/lib/supabase/server"
      );
      expect(code, `Client imports email module: ${file}`).not.toContain("@/lib/email");
      expect(code, `Client reads server env: ${file}`).not.toContain("@/lib/env");
      expect(code, `Client reads service role key: ${file}`).not.toMatch(
        /process\.env\.(SUPABASE_SERVICE_ROLE_KEY|RESEND_API_KEY|FRO_SIGNING_SECRET)/
      );
      expect(code, `Client imports server data layer: ${file}`).not.toContain(
        "@/lib/data/applications"
      );
    }

    const envExample = fs.readFileSync(path.join(ROOT, ".env.example"), "utf8");
    expect(envExample).toContain("NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co");
    expect(envExample).toContain("onboarding@resend.dev");
    expect(envExample).toContain("FRO_OWNER_EMAIL=");
    expect(envExample).not.toMatch(/sb_secret_[A-Za-z0-9]/);
    expect(envExample).not.toMatch(/sb_publishable_[A-Za-z0-9]/);
    expect(envExample).not.toMatch(/re_[A-Za-z0-9]{12,}/);
  });

  it("documents the simplified architecture in the README", () => {
    const readme = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");
    expect(readme).toContain("account-free");
    expect(readme).toContain("renewal_applications");
    expect(readme).toContain("onboarding@resend.dev");
    expect(readme).toContain("RESEND_API_KEY");
    expect(readme).toContain("SUPABASE_SERVICE_ROLE_KEY");
    expect(readme).toContain("Chirrayu Sharma");
    expect(readme).toContain("FRO_OWNER_EMAIL");
    expect(readme).not.toContain("Supabase Auth +");
  });

  it("ships production hardening: security headers, durable rate limiting, signed delivery reports", () => {
    const nextConfig = fs.readFileSync(path.join(ROOT, "next.config.ts"), "utf8");
    for (const header of [
      "X-Content-Type-Options",
      "X-Frame-Options",
      "Content-Security-Policy",
      "Referrer-Policy",
      "Permissions-Policy",
      "Strict-Transport-Security",
    ]) {
      expect(nextConfig, `Missing security header: ${header}`).toContain(header);
    }

    const migration = fs.readFileSync(
      path.join(ROOT, "supabase/migrations/0001_renewal_applications.sql"),
      "utf8"
    );
    expect(migration).toContain("CREATE TABLE IF NOT EXISTS public.submission_rate_events");
    expect(migration).toContain("consume_submission_rate_limit");
    expect(migration).toContain("pg_advisory_xact_lock");
    expect(migration).toContain("GRANT EXECUTE ON FUNCTION public.consume_submission_rate_limit");
    expect(migration).toContain("TO service_role");

    const route = fs.readFileSync(
      path.join(ROOT, "src/app/api/renewals/route.ts"),
      "utf8"
    );
    expect(route).toContain("consumeDurableRateLimit");
    expect(route).toContain("signDeliveryToken");
    expect(route).toContain("maxDuration");

    const successPage = fs.readFileSync(
      path.join(ROOT, "src/app/success/[applicationNumber]/page.tsx"),
      "utf8"
    );
    expect(successPage).toContain("verifyDeliveryToken");
    expect(successPage).toContain('dynamic = "force-dynamic"');

    const robots = fs.readFileSync(path.join(ROOT, "src/app/robots.ts"), "utf8");
    expect(robots).toContain('"/success/"');
    expect(robots).toContain('"/api/"');
  });
});

describe("Interactive experience integrity", () => {
  it("keeps interface sound disabled by default outside explicit user opt-in", () => {
    expect(isSoundEnabledStored()).toBe(false);
  });

  it("keeps the FRO interactive component set in place", () => {
    const requiredFiles = [
      "src/components/CustomCursor.tsx",
      "src/components/ExperienceProvider.tsx",
      "src/components/ScrollProgressBar.tsx",
      "src/components/ConfettiBurst.tsx",
      "src/components/MembershipCard.tsx",
      "src/components/ApplicationForm.tsx",
      "src/components/motion/AnimatedStamp.tsx",
      "src/components/motion/CopyAction.tsx",
      "src/components/motion/HoverScale.tsx",
      "src/components/motion/InteractiveTooltip.tsx",
      "src/components/motion/MagneticButton.tsx",
      "src/components/motion/MascotReaction.tsx",
      "src/components/motion/ScrollReveal.tsx",
      "src/components/motion/TiltCard.tsx",
    ];
    for (const relPath of requiredFiles) {
      expect(
        fs.existsSync(path.join(ROOT, relPath)),
        `Missing interactive component: ${relPath}`
      ).toBe(true);
    }
  });
});
