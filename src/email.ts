import type { Bindings } from "./types";

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function buildOtpEmailHtml(params: { name?: string; otpCode: string; logoUrl: string }): string {
  const greetingName = params.name?.trim() ? escapeHtml(params.name.trim()) : "there";
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Track My Rupee — Email Verification OTP</title>
</head>
<body style="margin:0;padding:0;background-color:#FAF7EF;font-family:Inter,Segoe UI,Arial,sans-serif;color:#061B68;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FAF7EF;padding:28px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:480px;background-color:#FFFFFF;border-radius:16px;border:2px solid #EB9323;overflow:hidden;box-shadow:0 6px 20px rgba(6,27,104,0.08);">
          <tr>
            <td align="center" style="background-color:#061B68;padding:24px 20px;border-bottom:3px solid #EB9323;">
              <img src="${escapeHtml(params.logoUrl)}" alt="Track My Rupee" width="128" style="display:block;border-radius:12px;background:#FAF7EF;padding:6px;margin:0 auto 12px auto;" />
              <div style="font-size:22px;font-weight:700;letter-spacing:0.5px;">
                <span style="color:#EB9323;">Track</span> <span style="color:#FAF7EF;">My Rupee</span>
              </div>
              <div style="font-size:10px;letter-spacing:3px;text-transform:uppercase;color:#EB9323;margin-top:4px;">
                Income &bull; Tracking &bull; Growth
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 24px;">
              <h1 style="margin:0 0 10px 0;font-size:20px;color:#061B68;">Verify Your Email Address</h1>
              <p style="margin:0 0 18px 0;font-size:14px;line-height:1.6;color:#243573;">
                Hi <strong>${greetingName}</strong>, welcome to <strong>Track My Rupee</strong>! Use the one-time verification code below to verify your email and unlock your private AES-256 encrypted ledger:
              </p>
              <div style="background-color:#FAF7EF;border:2px dashed #EB9323;border-radius:12px;padding:18px;text-align:center;margin:0 0 18px 0;">
                <div style="font-size:11px;text-transform:uppercase;letter-spacing:2px;color:#C96F12;font-weight:700;margin-bottom:6px;">
                  Your Verification OTP
                </div>
                <div style="font-family:'IBM Plex Mono',Consolas,monospace;font-size:32px;font-weight:700;letter-spacing:8px;color:#061B68;">
                  ${escapeHtml(params.otpCode)}
                </div>
              </div>
              <p style="margin:0 0 8px 0;font-size:13px;line-height:1.5;color:#475589;">
                This code expires in <strong>5 minutes</strong>. For your security, never share this OTP with anyone.
              </p>
              <p style="margin:0;font-size:12px;color:#64748B;">
                If you did not request to create a Track My Rupee account, you can safely ignore this email.
              </p>
            </td>
          </tr>
          <tr>
            <td align="center" style="background-color:#FAF7EF;padding:14px 20px;border-top:1px solid rgba(6,27,104,0.1);font-size:11px;color:#475589;">
              Track My Rupee &middot; Encrypted Personal Finance &amp; Interest Ledger
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendOtpEmail(
  env: Bindings,
  toEmail: string,
  name: string | undefined,
  otpCode: string
): Promise<{ sent: boolean; provider?: string }> {
  const appUrl = (env.APP_URL || "https://trackmyrupee.pages.dev").replace(/\/$/, "");
  const logoUrl = `${appUrl}/logo.png`;
  const html = buildOtpEmailHtml({ name, otpCode, logoUrl });
  const text = `Hi ${name?.trim() || "there"},\n\nWelcome to Track My Rupee! Your email verification OTP is: ${otpCode}\n\nThis code expires in 5 minutes. Never share this OTP with anyone.`;
  const subject = `${otpCode} is your Track My Rupee verification code`;

  // 1. Google Apps Script Web App (Free Gmail relay, works for any recipient with no custom domain)
  if (env.GMAIL_WEBHOOK_URL) {
    try {
      const res = await fetch(env.GMAIL_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          secret: env.GMAIL_WEBHOOK_SECRET || "",
          to: toEmail,
          subject,
          html,
          text,
        }),
      });
      if (res.ok) {
        const data = (await res.json().catch(() => ({}))) as { ok?: boolean };
        if (data.ok !== false) return { sent: true, provider: "gmail-webhook" };
      }
    } catch {
      // fall through
    }
  }

  // 2. Brevo (Free 300 emails/day, works with single verified Gmail sender)
  if (env.BREVO_API_KEY) {
    try {
      const fromRaw = env.EMAIL_FROM || "noreply@trackmyrupee.pages.dev";
      const match = /<([^>]+)>/.exec(fromRaw);
      const senderEmail = match ? match[1] : fromRaw;
      const res = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          "api-key": env.BREVO_API_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sender: { name: "Track My Rupee", email: senderEmail },
          to: [{ email: toEmail, name: name?.trim() || undefined }],
          subject,
          htmlContent: html,
          textContent: text,
        }),
      });
      if (res.ok) return { sent: true, provider: "brevo" };
    } catch {
      // fall through
    }
  }

  // 3. Resend
  if (env.RESEND_API_KEY) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: env.EMAIL_FROM || "Track My Rupee <onboarding@resend.dev>",
          to: [toEmail],
          subject,
          html,
          text,
        }),
      });
      if (res.ok) return { sent: true, provider: "resend" };
    } catch {
      // fall through
    }
  }

  // 4. SendGrid
  if (env.SENDGRID_API_KEY) {
    try {
      const fromRaw = env.EMAIL_FROM || "noreply@trackmyrupee.pages.dev";
      const match = /<([^>]+)>/.exec(fromRaw);
      const senderEmail = match ? match[1] : fromRaw;
      const res = await fetch("https://api.sendgrid.com/v3/mail/send", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.SENDGRID_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          personalizations: [{ to: [{ email: toEmail }] }],
          from: { email: senderEmail, name: "Track My Rupee" },
          subject,
          content: [
            { type: "text/plain", value: text },
            { type: "text/html", value: html },
          ],
        }),
      });
      if (res.ok) return { sent: true, provider: "sendgrid" };
    } catch {
      // fall through
    }
  }

  return { sent: false };
}
