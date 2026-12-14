-- Ensure auth_accounts table exists alongside user_vaults (non-destructive).
CREATE TABLE IF NOT EXISTS user_vaults (
  vault_id   TEXT PRIMARY KEY,
  iv         TEXT NOT NULL,
  ciphertext TEXT NOT NULL,
  version    INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS auth_accounts (
  phone_hash    TEXT PRIMARY KEY,
  vault_id      TEXT NOT NULL UNIQUE,
  vault_salt    TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at    TEXT NOT NULL
);
