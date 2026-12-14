export interface Bindings {
  DB: D1Database;
  ALLOWED_ORIGINS?: string;
  AUTH_SECRET?: string;
  APP_URL?: string;
  /** Optional Google Apps Script Web App URL for sending OTP emails directly from your Gmail. */
  GMAIL_WEBHOOK_URL?: string;
  GMAIL_WEBHOOK_SECRET?: string;
  /** Optional Brevo API key (`npx wrangler secret put BREVO_API_KEY`). */
  BREVO_API_KEY?: string;
  /** Optional Resend API key (`npx wrangler secret put RESEND_API_KEY`). */
  RESEND_API_KEY?: string;
  /** Optional SendGrid API key (`npx wrangler secret put SENDGRID_API_KEY`). */
  SENDGRID_API_KEY?: string;
  EMAIL_FROM?: string;
}

export interface EncryptedVaultRecord {
  vaultId: string;
  iv: string;
  ciphertext: string;
  version: number;
  updatedAt: string;
}

export interface HashedAccountRecord {
  vaultId: string;
  phoneHash: string;
  emailHash: string;
  vaultSalt: string;
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
}
