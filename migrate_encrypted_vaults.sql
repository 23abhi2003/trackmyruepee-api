-- Recreate clean auth_accounts (mobile + password only) and user_vaults.
DROP TABLE IF EXISTS auth_accounts;
DROP TABLE IF EXISTS user_vaults;

CREATE TABLE IF NOT EXISTS user_vaults (
  vault_id   TEXT PRIMARY KEY,
  iv         TEXT NOT NULL,
  ciphertext TEXT NOT NULL,
  version    INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS auth_accounts (
  vault_id      TEXT PRIMARY KEY,
  phone_hash    TEXT NOT NULL UNIQUE,
  vault_salt    TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at    TEXT NOT NULL
);
