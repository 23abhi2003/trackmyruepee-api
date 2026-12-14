# Track My Rupee — Encrypted Backend (`trackmyrupee-api`)

Cloudflare Worker + D1 (SQLite) API for **Track My Rupee**, built with [Hono](https://hono.dev/).

## Security Model
- **Zero Plaintext User Info in Database**: Users create accounts via **Email OTP** + Mobile + Password (`POST /api/auth/send-otp`, `POST /api/auth/register`). Only one-way HMAC hashes (`email_hash`, `phone_hash`) and PBKDF2 password hashes are stored in `auth_accounts`.
- **Per-User Isolation**: Each user receives an HMAC-SHA256 signed session token bound to an opaque `vaultId` (`v_...`).
- **End-to-End Encrypted D1 Vault (`user_vaults`)**: All financial data (`expenses`, `incomes`, `interests`, `lends`, `chitts`) and user profile (`name`, `email`, `phone`, `dp`) are encrypted in the browser with `AES-256-GCM` before sending to `PUT /api/vault`.

## Branded Email OTP Setup (Choose Any 1 Option)

### Option 1: Free Gmail Relay (Google Apps Script — No Domain Needed)
1. Open [script.google.com](https://script.google.com) with your Gmail account and create a new project.
2. Paste [google-apps-script-email.gs](./google-apps-script-email.gs).
3. Click **Deploy → New deployment → Web app** (`Execute as: Me`, `Who has access: Anyone`).
4. Copy the Web App URL and run:
   ```powershell
   cd D:\trackmyrupee-api
   npx wrangler secret put GMAIL_WEBHOOK_URL
   ```

### Option 2: Brevo / Resend / SendGrid
Set one of these Cloudflare Worker secrets:
```powershell
npx wrangler secret put BREVO_API_KEY
# or:
npx wrangler secret put RESEND_API_KEY
# or:
npx wrangler secret put SENDGRID_API_KEY
```
*(If using Brevo/SendGrid with your Gmail sender, update `EMAIL_FROM` in `wrangler.toml` to your verified Gmail address.)*

## Database Migration
```bash
npm run db:migrate:local
npm run db:migrate:remote
```
