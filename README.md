# Track My Rupee — Encrypted Backend (`trackmyrupee-api`)

Cloudflare Worker + D1 (SQLite) API for **Track My Rupee**, built with [Hono](https://hono.dev/).

## Security Model
- **Zero Plaintext User Info in Database**: Users create accounts via **Email OTP** + Mobile + Password (`POST /api/auth/send-otp`, `POST /api/auth/register`). Only one-way HMAC hashes (`email_hash`, `phone_hash`) and PBKDF2 password hashes are stored in `auth_accounts`.
- **Per-User Isolation**: Each user receives an HMAC-SHA256 signed session token bound to an opaque `vaultId` (`v_...`).
- **End-to-End Encrypted D1 Vault (`user_vaults`)**: All financial data (`expenses`, `incomes`, `interests`, `lends`, `chitts`) and user profile (`name`, `email`, `phone`, `dp`) are encrypted in the browser with `AES-256-GCM` before sending to `PUT /api/vault`.

## Branded Email OTP Setup
Set a Resend (or Brevo) API key as a Cloudflare secret to deliver real HTML emails containing the Track My Rupee logo, welcome message, and 6-digit OTP:
```bash
npx wrangler secret put RESEND_API_KEY
# or:
npx wrangler secret put BREVO_API_KEY
npx wrangler secret put AUTH_SECRET
```
Without an email provider secret, `/api/auth/send-otp` returns `demoOtp` for testing.

## Database Migration
```bash
npm run db:migrate:local
npm run db:migrate:remote
```
