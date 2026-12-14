-- Track My Rupee — Encrypted User Vault D1 Schema
-- Login person information (phone, PIN, name) is NEVER stored in the database.
-- Each user is identified only by an opaque HMAC-derived `vault_id`, and all
-- financial records are stored as client-side AES-256-GCM encrypted ciphertext.

CREATE TABLE IF NOT EXISTS user_vaults (
  vault_id   TEXT PRIMARY KEY,
  iv         TEXT NOT NULL,
  ciphertext TEXT NOT NULL,
  version    INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL
);
