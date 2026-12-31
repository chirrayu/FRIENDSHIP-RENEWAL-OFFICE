import { getFromEmail, isEmailDeliveryConfigured } from "@/lib/env";
import type { MembershipTier } from "@/lib/tiers";
import type { EmailDeliverySummary } from "@/lib/types";

export interface ApplicantConfirmationEmailInput {
  toEmail: string;
  applicationNumber: string;
  applicantName: string;
  friendName: string;
  friendEmail?: string | null;
  friendshipTier: MembershipTier;
  personalMessage?: string | null;
  renewalDate: string;
  validUntilDate: string;
  receiptUrl: string;
}

export interface FriendInvitationEmailInput {
  toEmail: string;
  applicationNumber: string;
  applicantName: string;
  friendName: string;
  friendshipTier: MembershipTier;
  personalMessage?: string | null;
}

const BRAND = {
  bg: "#101010",
  card: "#171214",
  panel: "#101010",
  border: "#393834",
  red: "#F04438",
  redDark: "#C92535",
  text: "#E9E6DF",
  muted: "#A6A39D",
  success: "#64C78B",
  warning: "#E5B85C",
  mono: "ui-monospace,SFMono-Regular,Menlo,Consolas,'Liberation Mono',monospace",
  sans: "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif",
} as const;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function firstNameOf(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] || fullName;
}

function safeHttpUrl(value: string): string {
  try {
    const parsed = new URL(value);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
  } catch {
    // Fall through to the office homepage below.
  }
  return "https://friendship-renewal-office.example";
}

function detailRow(label: string, value: string, valueColor: string = BRAND.text): string {
  return `
    <tr>
      <td style="padding:8px 6px;border-bottom:1px solid ${BRAND.border};font-family:${BRAND.mono};font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:${BRAND.muted};" valign="top">${escapeHtml(label)}</td>
      <td align="right" style="padding:8px 6px;border-bottom:1px solid ${BRAND.border};font-family:${BRAND.sans};font-size:14px;font-weight:600;color:${valueColor};" valign="top">${escapeHtml(value)}</td>
    </tr>`;
}

/**
 * Official-looking approval certificate sent to the applicant. Contains FRO
 * branding, application/membership number, both names, tier, renewal date,
 * validity period, an APPROVED stamp, and a government-style message.
 */
export function buildApplicantConfirmationHtml(
  input: ApplicantConfirmationEmailInput
): string {
  const receiptUrl = safeHttpUrl(input.receiptUrl);
  const friendName = escapeHtml(input.friendName);
  const friendFirst = escapeHtml(firstNameOf(input.friendName));
  const safeMsgBlock = input.personalMessage
    ? `
      <div style="margin:20px 0;padding:14px 16px;background:#191919;border-left:3px solid ${BRAND.red};border-radius:6px;">
        <p style="margin:0 0 6px;font-family:${BRAND.mono};font-size:10px;letter-spacing:0.12em;text-transform:uppercase;color:${BRAND.muted};">
          ATTACHED PETITION STATEMENT
        </p>
        <p style="margin:0;color:${BRAND.text};font-style:italic;font-size:14px;line-height:1.5;">
          &ldquo;${escapeHtml(input.personalMessage)}&rdquo;
        </p>
      </div>`
    : "";

  const friendConsentNotice = input.friendEmail
    ? `
      <div style="margin:20px 0;padding:14px 16px;background:#1B1316;border:1px solid rgba(229,184,92,0.45);border-radius:8px;">
        <p style="margin:0 0 4px;font-family:${BRAND.mono};font-size:10px;letter-spacing:0.12em;text-transform:uppercase;color:${BRAND.warning};">
          FRIEND CONSENT STATUS &middot; AWAITING EXPLICIT CONSENT
        </p>
        <p style="margin:0;color:${BRAND.text};font-size:13px;line-height:1.55;">
          An invitation-only notice was sent to <strong>${friendName}</strong> at the office&rsquo;s configured notification address. This is only an invitation: the Bureau does not record, imply, or assume that ${friendFirst} has accepted. Your friendship is mutually renewed only once ${friendFirst} explicitly tells you yes.
        </p>
      </div>`
    : `
      <div style="margin:20px 0;padding:14px 16px;background:#191919;border:1px solid ${BRAND.border};border-radius:8px;">
        <p style="margin:0;font-family:${BRAND.mono};font-size:10px;letter-spacing:0.12em;text-transform:uppercase;color:${BRAND.muted};">
          FRIEND CONSENT STATUS &middot; NOT NOTIFIED BY EMAIL
        </p>
        <p style="margin:6px 0 0;color:${BRAND.text};font-size:13px;line-height:1.55;">
          No automatic notice was sent to ${friendName}. Forward this certificate to ${friendFirst} and get an explicit yes before treating the friendship as mutually renewed &mdash; silence is not consent.
        </p>
      </div>`;

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>Friendship Renewal Approved &middot; ${escapeHtml(input.applicationNumber)}</title>
  </head>
  <body style="margin:0;padding:0;background:${BRAND.bg};">
    <div style="background:${BRAND.bg};color:${BRAND.text};font-family:${BRAND.sans};padding:32px 16px;">
      <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="max-width:600px;margin:0 auto;background:${BRAND.card};border:1px solid rgba(240,68,56,0.35);border-radius:12px;overflow:hidden;">
        <tr>
          <td style="background:#1F1316;border-bottom:1px solid rgba(240,68,56,0.28);padding:18px 24px;">
            <p style="margin:0;font-family:${BRAND.mono};font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:${BRAND.red};">
              FRIENDSHIP RENEWAL OFFICE&trade; &middot; OFFICE OF ${friendName.toUpperCase()}
            </p>
            <p style="margin:6px 0 0;font-family:${BRAND.mono};font-size:11px;letter-spacing:0.1em;text-transform:uppercase;color:${BRAND.muted};">
              OFFICIAL CERTIFICATE OF RENEWAL &middot; FORM FRO-02
            </p>
          </td>
        </tr>
        <tr>
          <td style="padding:28px 24px;">
            <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
              <tr>
                <td valign="top">
                  <p style="margin:0 0 6px;font-family:${BRAND.mono};font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:${BRAND.success};">
                    &#9679; APPLICATION RECEIVED &amp; CERTIFIED
                  </p>
                  <h1 style="margin:0;font-family:${BRAND.sans};font-size:30px;line-height:1.05;text-transform:uppercase;font-style:italic;font-weight:800;color:${BRAND.text};">
                    FRIENDSHIP <span style="color:${BRAND.red};">RENEWED!</span>
                  </h1>
                </td>
                <td align="right" valign="top" style="padding-left:12px;">
                  <div style="display:inline-block;padding:8px 12px;border:3px solid ${BRAND.red};border-radius:6px;font-family:${BRAND.mono};font-size:14px;font-weight:700;letter-spacing:0.16em;color:${BRAND.red};text-transform:uppercase;transform:rotate(-6deg);">
                    APPROVED
                    <div style="margin-top:2px;font-size:8px;letter-spacing:0.12em;color:${BRAND.red};">FRO &middot; OFFICIAL SEAL</div>
                  </div>
                </td>
              </tr>
            </table>

            <p style="margin:18px 0 0;color:${BRAND.muted};font-size:14px;line-height:1.65;">
              Dear <strong style="color:${BRAND.text};">${escapeHtml(input.applicantName)}</strong>, be advised that pursuant to Bureau Ordinance 04-B, your application to renew your friendship with <strong style="color:${BRAND.text};">${friendName}</strong> has been received, stamped with moderate enthusiasm, and entered into the permanent nonsense registry. This certificate confirms your filing; it does not confirm ${friendName}&rsquo;s acceptance.
            </p>

            <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="margin:22px 0;background:${BRAND.panel};border:1px solid ${BRAND.border};border-radius:10px;padding:8px 12px;">
              ${detailRow("Membership / App No.", input.applicationNumber, BRAND.red)}
              ${detailRow("Applicant", input.applicantName)}
              ${detailRow("Friend Being Renewed", input.friendName)}
              ${detailRow("Friendship Tier", input.friendshipTier)}
              ${detailRow("Renewal Date", input.renewalDate)}
              ${detailRow("Validity Period", `1 year (valid until ${input.validUntilDate})`, BRAND.success)}
            </table>

            ${safeMsgBlock}
            ${friendConsentNotice}

            <p style="margin:24px 0 18px;">
              <a href="${escapeHtml(receiptUrl)}" style="display:inline-block;background:${BRAND.redDark};color:#FFFFFF;padding:13px 24px;border-radius:8px;text-decoration:none;font-family:${BRAND.mono};font-size:12px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;">
                VIEW YOUR OFFICIAL CERTIFICATE &rarr;
              </a>
            </p>

            <p style="margin:0;color:${BRAND.muted};font-size:12px;line-height:1.6;">
              Keep this link private: it is your personal receipt. Public license checks at the Office registry show only your application number, tier, status, and dates &mdash; never your email, your friend&rsquo;s email, or your personal message.
            </p>

            <p style="margin:18px 0 0;border-top:1px solid ${BRAND.border};padding-top:14px;font-family:${BRAND.mono};font-size:11px;line-height:1.6;color:${BRAND.muted};">
              Not a real government. Emotional damage possible. Leaving reels unanswered for 9+ business days may constitute a Spirit of the Act violation. Failure to respond to this certificate does not incur fines, only vibes.
            </p>

            <p style="margin:14px 0 0;font-family:${BRAND.mono};font-size:10px;letter-spacing:0.08em;text-transform:uppercase;color:${BRAND.muted};">
              Issued by the Office of Unreasonable Paperwork &middot; File retained for one (1) annual cycle &middot; No refunds
            </p>
          </td>
        </tr>
      </table>
    </div>
  </body>
</html>`;
}

/**
 * Invitation notice for the friend being renewed (Chirrayu Sharma). Strictly
 * framed as an invitation: it never states or implies that the friend has
 * accepted the renewal, and it makes explicit that mutual renewal requires
 * their own consent.
 */
export function buildFriendInvitationHtml(
  input: FriendInvitationEmailInput
): string {
  const friendFirst = escapeHtml(firstNameOf(input.friendName));
  const safeMsgBlock = input.personalMessage
    ? `
      <div style="margin:20px 0;padding:14px 16px;background:#191919;border-left:3px solid ${BRAND.warning};border-radius:6px;">
        <p style="margin:0 0 6px;font-family:${BRAND.mono};font-size:10px;letter-spacing:0.12em;text-transform:uppercase;color:${BRAND.muted};">
          PERSONAL NOTE FROM ${escapeHtml(input.applicantName)}
        </p>
        <p style="margin:0;color:${BRAND.text};font-style:italic;font-size:14px;line-height:1.5;">
          &ldquo;${escapeHtml(input.personalMessage)}&rdquo;
        </p>
      </div>`
    : "";

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>Friendship Renewal Invitation &middot; ${escapeHtml(input.applicationNumber)}</title>
  </head>
  <body style="margin:0;padding:0;background:${BRAND.bg};">
    <div style="background:${BRAND.bg};color:${BRAND.text};font-family:${BRAND.sans};padding:32px 16px;">
      <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="max-width:600px;margin:0 auto;background:${BRAND.card};border:1px solid rgba(229,184,92,0.4);border-radius:12px;overflow:hidden;">
        <tr>
          <td style="background:#1F1516;border-bottom:1px solid rgba(229,184,92,0.3);padding:18px 24px;">
            <p style="margin:0;font-family:${BRAND.mono};font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:${BRAND.warning};">
              FRIENDSHIP RENEWAL OFFICE&trade; &middot; INVITATION NOTICE
            </p>
            <p style="margin:6px 0 0;font-family:${BRAND.mono};font-size:11px;letter-spacing:0.1em;text-transform:uppercase;color:${BRAND.muted};">
              NOT A RENEWAL CONFIRMATION
            </p>
          </td>
        </tr>
        <tr>
          <td style="padding:28px 24px;">
            <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
              <tr>
                <td valign="top">
                  <p style="margin:0 0 6px;font-family:${BRAND.mono};font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:${BRAND.warning};">
                    &#9650; EXPLICIT CONSENT REQUIRED
                  </p>
                  <h1 style="margin:0;font-family:${BRAND.sans};font-size:27px;line-height:1.05;text-transform:uppercase;font-style:italic;font-weight:800;color:${BRAND.text};">
                    YOU HAVE BEEN <span style="color:${BRAND.red};">INVITED.</span>
                  </h1>
                </td>
                <td align="right" valign="top" style="padding-left:12px;">
                  <span style="display:inline-block;padding:6px 10px;border:2px solid ${BRAND.warning};border-radius:6px;font-family:${BRAND.mono};font-size:11px;font-weight:700;letter-spacing:0.12em;color:${BRAND.warning};text-transform:uppercase;">
                    PENDING CONSENT
                  </span>
                </td>
              </tr>
            </table>

            <p style="margin:18px 0 0;color:${BRAND.text};font-size:14px;line-height:1.65;">
              Hey <strong>${friendFirst}</strong> &mdash; <strong>${escapeHtml(input.applicantName)}</strong> submitted Friendship Renewal Application <strong>${escapeHtml(input.applicationNumber)}</strong> to renew their friendship with you, <strong>${escapeHtml(input.friendName)}</strong>, and selected the <strong>${escapeHtml(input.friendshipTier)}</strong> tier.
            </p>
            <p style="margin:12px 0 0;color:${BRAND.muted};font-size:13px;line-height:1.65;">
              This is strictly an invitation, not a confirmation. <strong style="color:${BRAND.text};">You have not accepted anything, and the Bureau has not recorded your consent.</strong> Your friendship is only treated as mutually renewed if you personally, explicitly tell ${escapeHtml(input.applicantName)} that you agree. Ignoring this email changes nothing.
            </p>

            ${safeMsgBlock}

            <div style="margin:20px 0;padding:14px 16px;background:${BRAND.panel};border:1px solid ${BRAND.border};border-radius:8px;">
              <p style="margin:0;font-family:${BRAND.mono};font-size:10px;letter-spacing:0.12em;text-transform:uppercase;color:${BRAND.muted};">
                HOW TO RESPOND
              </p>
              <p style="margin:6px 0 0;color:${BRAND.text};font-size:13px;line-height:1.6;">
                No account, portal, or signature is required. Reply to ${escapeHtml(input.applicantName)} directly and say &ldquo;yes, I consent to renewing this nonsense&rdquo; (or a suitably dramatic equivalent). Declining is allowed, though Sunday memes may get mildly awkward.
              </p>
            </div>

            <p style="margin:0;border-top:1px solid ${BRAND.border};padding-top:14px;font-family:${BRAND.mono};font-size:11px;line-height:1.6;color:${BRAND.muted};">
              You received this one-time notice because ${escapeHtml(input.applicantName)} filed Form FRO-02 naming you, ${escapeHtml(input.friendName)}. Not a real government. No accounts, no passwords, no further paperwork.
            </p>
          </td>
        </tr>
      </table>
    </div>
  </body>
</html>`;
}

async function dispatchViaResend(params: {
  to: string;
  subject: string;
  html: string;
  successDetail: string;
}): Promise<EmailDeliverySummary> {
  if (!isEmailDeliveryConfigured()) {
    return {
      status: "not_configured",
      detail:
        "Development mode: Resend is not configured (RESEND_API_KEY missing). Your application is saved, and no email was sent.",
    };
  }

  const apiKey = process.env.RESEND_API_KEY!.trim();
  const from = getFromEmail();

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject: params.subject,
        html: params.html,
      }),
      signal: AbortSignal.timeout(10_000),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error(
        `[FRO] Resend rejected email (${res.status}):`,
        errText.slice(0, 300)
      );
      let reason = `Resend returned ${res.status}`;
      try {
        const parsed = JSON.parse(errText) as { message?: string };
        if (parsed.message) reason = `${reason}: ${parsed.message}`;
      } catch {
        // Keep the status-only reason.
      }
      return {
        status: "failed",
        detail: `${reason}. Your application is saved, but the email was not delivered.`,
      };
    }

    return {
      status: "sent",
      detail: params.successDetail,
    };
  } catch (err) {
    return {
      status: "failed",
      detail:
        err instanceof Error
          ? `Network error while sending email: ${err.message}. Your application is saved, but the email was not delivered.`
          : "Network error while sending email. Your application is saved, but the email was not delivered.",
    };
  }
}

export async function sendApplicantConfirmationEmail(
  input: ApplicantConfirmationEmailInput
): Promise<EmailDeliverySummary> {
  const html = buildApplicantConfirmationHtml(input);
  return dispatchViaResend({
    to: input.toEmail,
    subject: `[FRO ${input.applicationNumber}] APPROVED — Official Friendship Renewal Certificate`,
    html,
    successDetail: `Official confirmation email sent to ${input.toEmail}.`,
  });
}

export async function sendFriendInvitationEmail(
  input: FriendInvitationEmailInput
): Promise<EmailDeliverySummary> {
  const html = buildFriendInvitationHtml(input);
  return dispatchViaResend({
    to: input.toEmail,
    subject: `[FRO ${input.applicationNumber}] Invitation only: ${input.applicantName} wants to renew your friendship`,
    html,
    successDetail: `Invitation-only notice sent to ${input.toEmail}. No friend consent has been recorded.`,
  });
}
