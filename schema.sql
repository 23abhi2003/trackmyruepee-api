-- Track My Rupee — Encrypted User Vault & Hashed Auth D1 Schema
-- Plaintext personal info (name, email, mobile, password) is NEVER stored in D1.
-- `auth_accounts` stores only one-way HMAC hashes and PBKDF2 password hashes.
-- `user_vaults` stores only AES-256-GCM encrypted financial & profile data.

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
  email_hash    TEXT NOT NULL UNIQUE,
  vault_salt    TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at    TEXT NOT NULL
);
