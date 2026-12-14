# Track My Rupee — Encrypted Backend (`trackmyrupee-api`)

Cloudflare Worker + D1 (SQLite) API for **Track My Rupee**, built with [Hono](https://hono.dev/).

## Security Model
- **Zero Plaintext User Info in Database**: Users create accounts with Mobile + Password (`POST /api/auth/register`). Only one-way HMAC phone hashes (`phone_hash`) and PBKDF2 password hashes are stored in `auth_accounts`.
- **Per-User Isolation**: Each user receives an HMAC-SHA256 signed session token bound to an opaque `vaultId` (`v_...`).
- **End-to-End Encrypted D1 Vault (`user_vaults`)**: All financial data (`expenses`, `incomes`, `interests`, `lends`, `chitts`) and user profile (`name`, `phone`, `dp`) are encrypted in the browser with `AES-256-GCM` before sending to `PUT /api/vault`.

## Production Secret
```powershell
npx wrangler secret put AUTH_SECRET
```

## Database Migration
```bash
npm run db:migrate:local
npm run db:migrate:remote
```
