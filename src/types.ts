export interface Bindings {
  DB: D1Database;
  ALLOWED_ORIGINS?: string;
  AUTH_SECRET?: string;
  /** Public URL hosting `/logo.png` for HTML emails (e.g. https://trackmyrupee.pages.dev). */
  APP_URL?: string;
  /** Optional Resend API key (`npx wrangler secret put RESEND_API_KEY`) for sending Email OTPs. */
  RESEND_API_KEY?: string;
  /** Optional Brevo API key (`npx wrangler secret put BREVO_API_KEY`) as alternative email sender. */
  BREVO_API_KEY?: string;
  /** Sender address, e.g. "Track My Rupee <onboarding@resend.dev>" or verified domain. */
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
