-- Migration to drop legacy unencrypted tables and switch to encrypted per-user vaults.
DROP TABLE IF EXISTS expenses;
DROP TABLE IF EXISTS incomes;
DROP TABLE IF EXISTS interests;
DROP TABLE IF EXISTS lends;
DROP TABLE IF EXISTS chitts;

CREATE TABLE IF NOT EXISTS user_vaults (
  vault_id   TEXT PRIMARY KEY,
  iv         TEXT NOT NULL,
  ciphertext TEXT NOT NULL,
  version    INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL
);
