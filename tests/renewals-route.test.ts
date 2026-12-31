import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetRateLimitForTests } from "@/lib/security/rate-limit";

const mocks = vi.hoisted(() => ({
  createRenewalApplication: vi.fn(),
  sendApplicantConfirmationEmail: vi.fn(),
  sendFriendInvitationEmail: vi.fn(),
  consumeDurableRateLimit: vi.fn(),
}));

vi.mock("@/lib/data/applications", () => ({
  createRenewalApplication: mocks.createRenewalApplication,
}));

vi.mock("@/lib/email", () => ({
  sendApplicantConfirmationEmail: mocks.sendApplicantConfirmationEmail,
  sendFriendInvitationEmail: mocks.sendFriendInvitationEmail,
}));

vi.mock("@/lib/security/durable-rate-limit", () => ({
  consumeDurableRateLimit: mocks.consumeDurableRateLimit,
}));

import { GET, POST } from "@/app/api/renewals/route";
import { OFFICE_OWNER_NAME } from "@/lib/owner";
import { verifyDeliveryToken, verifyReceiptToken } from "@/lib/security/signing";

const VALID_PAYLOAD = {
  applicantName: "Alex Menace",
  applicantEmail: "Alex@Example.com",
  friendshipTier: "Certified Bestie",
  personalMessage: "Another year of bad decisions? Check yes.",
  consentConfirmed: true,
  website: "",
};

const ORIGINAL_OWNER_EMAIL = process.env.FRO_OWNER_EMAIL;

function makeRecord(overrides: Record<string, unknown> = {}) {
  return {
    id: "00000000-0000-0000-0000-000000000001",
    application_number: "FRO-2026-ABC123",
    applicant_name: "Alex Menace",
    applicant_email: "alex@example.com",
    friend_name: OFFICE_OWNER_NAME,
    friend_email: null,
    friendship_tier: "Certified Bestie",
    personal_message: "Another year of bad decisions? Check yes.",
    status: "approved",
    created_at: "2026-12-31T12:00:00.000Z",
    ...overrides,
  };
}

function postRequest(payload: Record<string, unknown>, ip: string): Request {
  return new Request("http://localhost:3000/api/renewals", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-forwarded-for": ip,
    },
    body: JSON.stringify(payload),
  });
}

describe("POST /api/renewals", () => {
  beforeEach(() => {
    resetRateLimitForTests();
    vi.clearAllMocks();
    delete process.env.FRO_OWNER_EMAIL;
    mocks.sendApplicantConfirmationEmail.mockResolvedValue({
      status: "sent",
      detail: "sent",
    });
    mocks.sendFriendInvitationEmail.mockResolvedValue({
      status: "sent",
      detail: "sent",
    });
    mocks.consumeDurableRateLimit.mockResolvedValue({
      allowed: true,
      retryAfterSeconds: 0,
      enforced: true,
    });
  });

  afterEach(() => {
    if (ORIGINAL_OWNER_EMAIL === undefined) {
      delete process.env.FRO_OWNER_EMAIL;
    } else {
      process.env.FRO_OWNER_EMAIL = ORIGINAL_OWNER_EMAIL;
    }
  });

  it("rejects GET with 405", async () => {
    const res = await GET();
    expect(res.status).toBe(405);
  });

  it("rejects malformed JSON and invalid payloads without touching the database", async () => {
    const badJson = new Request("http://localhost:3000/api/renewals", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": "10.0.0.1" },
      body: "{not json",
    });
    expect((await POST(badJson)).status).toBe(400);

    const invalid = await POST(
      postRequest({ applicantName: "A", applicantEmail: "nope" }, "10.0.0.2")
    );
    expect(invalid.status).toBe(422);
    const body = await invalid.json();
    expect(body.ok).toBe(false);
    expect(body.message).toBeTruthy();
    expect(mocks.createRenewalApplication).not.toHaveBeenCalled();
  });

  it("rejects honeypot fills before reaching storage", async () => {
    const res = await POST(
      postRequest(
        { ...VALID_PAYLOAD, website: "https://spam.example", formLoadedAt: Date.now() - 5000 },
        "10.0.0.3"
      )
    );
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.code).toBe("ABUSE_GUARD");
    expect(mocks.createRenewalApplication).not.toHaveBeenCalled();
  });

  it("returns 503 with a clear message when storage is unavailable", async () => {
    mocks.createRenewalApplication.mockResolvedValue({
      ok: false,
      message: "Apply migration 0001.",
    });
    const res = await POST(
      postRequest(
        { ...VALID_PAYLOAD, formLoadedAt: Date.now() - 5000 },
        "10.0.0.4"
      )
    );
    expect(res.status).toBe(503);
    const body = await res.json();
    expect(body.ok).toBe(false);
    expect(body.message).toContain("migration 0001");
    expect(mocks.sendApplicantConfirmationEmail).not.toHaveBeenCalled();
  });

  it("ignores client-supplied friend fields and fixes Chirrayu Sharma server-side", async () => {
    mocks.createRenewalApplication.mockResolvedValue({ ok: true, record: makeRecord() });

    const res = await POST(
      postRequest(
        {
          ...VALID_PAYLOAD,
          friendName: "Someone Else",
          friendEmail: "attacker@example.com",
          formLoadedAt: Date.now() - 5000,
        },
        "10.0.0.5"
      )
    );

    expect(res.status).toBe(201);
    expect(mocks.createRenewalApplication).toHaveBeenCalledTimes(1);
    const [input] = mocks.createRenewalApplication.mock.calls[0];
    expect(input.friendName).toBe("Chirrayu Sharma");
    expect(input.friendEmail).toBeNull();
    expect(JSON.stringify(input)).not.toContain("Someone Else");
    expect(JSON.stringify(input)).not.toContain("attacker@example.com");
    expect(mocks.sendFriendInvitationEmail).not.toHaveBeenCalled();
  });

  it("saves, emails the applicant, and returns a signed private success path (development email mode, no owner email)", async () => {
    mocks.createRenewalApplication.mockResolvedValue({ ok: true, record: makeRecord() });
    mocks.sendApplicantConfirmationEmail.mockResolvedValue({
      status: "not_configured",
      detail: "Development mode: no email sent.",
    });

    const res = await POST(
      postRequest(
        {
          ...VALID_PAYLOAD,
          formLoadedAt: Date.now() - 5000,
        },
        "10.0.0.6"
      )
    );

    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.applicationNumber).toBe("FRO-2026-ABC123");
    expect(body.successPath).toMatch(
      /^\/success\/FRO-2026-ABC123\?token=[a-f0-9]{64}&email=not_configured&delivery=[a-f0-9]{64}$/
    );
    expect(body.emailDelivery.applicant.status).toBe("not_configured");
    expect(body.emailDelivery.friendInvite).toBeNull();

    // The receipt token and the signed delivery report must both verify.
    const params = new URL(body.successPath, "http://localhost:3000").searchParams;
    expect(verifyReceiptToken("FRO-2026-ABC123", params.get("token"))).toBe(true);
    expect(
      verifyDeliveryToken(
        "FRO-2026-ABC123",
        "not_configured",
        "none",
        params.get("delivery")
      )
    ).toBe(true);
    // Tampering with the reported status must invalidate the report.
    expect(
      verifyDeliveryToken("FRO-2026-ABC123", "sent", "none", params.get("delivery"))
    ).toBe(false);

    expect(mocks.createRenewalApplication).toHaveBeenCalledTimes(1);
    const [input, applicationNumber] = mocks.createRenewalApplication.mock.calls[0];
    expect(input.applicantEmail).toBe("alex@example.com");
    expect(input.friendName).toBe("Chirrayu Sharma");
    expect(input.friendEmail).toBeNull();
    expect(applicationNumber).toMatch(/^FRO-\d{4}-[A-F0-9]{6}$/);

    expect(mocks.sendApplicantConfirmationEmail).toHaveBeenCalledTimes(1);
    const emailInput = mocks.sendApplicantConfirmationEmail.mock.calls[0][0];
    expect(emailInput.toEmail).toBe("alex@example.com");
    expect(emailInput.applicationNumber).toBe("FRO-2026-ABC123");
    expect(emailInput.friendName).toBe("Chirrayu Sharma");
    expect(emailInput.friendEmail).toBeNull();
    expect(emailInput.receiptUrl).toContain("/success/FRO-2026-ABC123?token=");
    expect(emailInput.receiptUrl).toMatch(/^https?:\/\//);
    expect(emailInput.renewalDate).toBe("December 31, 2026");
    expect(emailInput.validUntilDate).toBe("December 31, 2027");
    expect(mocks.sendFriendInvitationEmail).not.toHaveBeenCalled();
  });

  it("sends an invitation-only notice to FRO_OWNER_EMAIL and reports both delivery statuses", async () => {
    process.env.FRO_OWNER_EMAIL = "Owner@Example.com";
    mocks.createRenewalApplication.mockResolvedValue({
      ok: true,
      record: makeRecord({ friend_email: "owner@example.com" }),
    });

    const res = await POST(
      postRequest(
        { ...VALID_PAYLOAD, formLoadedAt: Date.now() - 5000 },
        "10.0.0.7"
      )
    );

    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.successPath).toContain("email=sent");
    expect(body.successPath).toContain("invite=sent");
    expect(body.successPath).toMatch(/[?&]delivery=[a-f0-9]{64}/);
    const params = new URL(body.successPath, "http://localhost:3000").searchParams;
    expect(
      verifyDeliveryToken("FRO-2026-ABC123", "sent", "sent", params.get("delivery"))
    ).toBe(true);
    expect(body.emailDelivery.friendInvite.status).toBe("sent");

    const [input] = mocks.createRenewalApplication.mock.calls[0];
    expect(input.friendName).toBe("Chirrayu Sharma");
    expect(input.friendEmail).toBe("owner@example.com");

    expect(mocks.sendFriendInvitationEmail).toHaveBeenCalledTimes(1);
    const inviteInput = mocks.sendFriendInvitationEmail.mock.calls[0][0];
    expect(inviteInput.toEmail).toBe("owner@example.com");
    expect(inviteInput.friendName).toBe("Chirrayu Sharma");
    expect(inviteInput).not.toHaveProperty("respondUrl");
  });

  it("enforces the shared durable rate limit before touching storage", async () => {
    mocks.consumeDurableRateLimit.mockResolvedValue({
      allowed: false,
      retryAfterSeconds: 120,
      enforced: true,
    });

    const res = await POST(
      postRequest(
        { ...VALID_PAYLOAD, formLoadedAt: Date.now() - 5000 },
        "10.0.0.8"
      )
    );

    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("120");
    const body = await res.json();
    expect(body.ok).toBe(false);
    expect(body.code).toBe("RATE_LIMITED");
    expect(mocks.createRenewalApplication).not.toHaveBeenCalled();
    expect(mocks.consumeDurableRateLimit).toHaveBeenCalledWith({
      ip: "10.0.0.8",
      email: "alex@example.com",
    });
  });

  it("rejects oversized request bodies with 413 before validation or storage", async () => {
    const res = await POST(
      postRequest(
        {
          ...VALID_PAYLOAD,
          personalMessage: "x".repeat(20 * 1024),
          formLoadedAt: Date.now() - 5000,
        },
        "10.0.0.9"
      )
    );
    expect(res.status).toBe(413);
    const body = await res.json();
    expect(body.ok).toBe(false);
    expect(mocks.createRenewalApplication).not.toHaveBeenCalled();
  });
});
