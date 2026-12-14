# Track My Rupee — Encrypted Backend (`trackmyrupee-api`)

Cloudflare Worker + D1 (SQLite) API for **Track My Rupee**, built with [Hono](https://hono.dev/).

## Security Model
- **Zero Login Info in Database**: Credentials (`USER1_PHONE` / `USER1_PIN` and `USER2_PHONE` / `USER2_PIN`) are checked in the Worker from environment secrets and are **never** written to D1.
- **Per-User Isolation**: Each user receives an HMAC-SHA256 signed session token bound to an opaque `vaultId` (`v_...`).
- **End-to-End Encrypted D1 Vault (`user_vaults`)**: All financial data (`expenses`, `incomes`, `interests`, `lends`, `chitts`) is encrypted in the browser with `AES-256-GCM` before it is sent to `PUT /api/vault`. D1 stores only `{ vault_id, iv, ciphertext, version, updated_at }`.

## Default Credentials (override with Wrangler Secrets!)
- User 1: `9704452180` / PIN `1982`
- User 2: `7661852181` / PIN `2003`

Set production secrets in Cloudflare:
```bash
npx wrangler secret put AUTH_SECRET
npx wrangler secret put USER1_PIN
npx wrangler secret put USER2_PIN
```

## Database Migration
```bash
npm run db:migrate:local
npm run db:migrate:remote
```
