-- Track My Rupee — D1 schema
-- Mirrors the anjaneyadecorations-api pattern: each table keeps the full record
-- as JSON in `data` plus indexed scalar columns for fast SQL filtering/sorting.

CREATE TABLE IF NOT EXISTS expenses (
  id           TEXT PRIMARY KEY,
  title        TEXT NOT NULL DEFAULT '',
  category     TEXT NOT NULL DEFAULT 'others',
  amount       REAL NOT NULL DEFAULT 0,
  date         TEXT NOT NULL DEFAULT '',
  payment_mode TEXT NOT NULL DEFAULT 'upi',
  data         TEXT NOT NULL,
  inserted_at  INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(date);
CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses(category);

CREATE TABLE IF NOT EXISTS incomes (
  id           TEXT PRIMARY KEY,
  source       TEXT NOT NULL DEFAULT '',
  category     TEXT NOT NULL DEFAULT 'others',
  amount       REAL NOT NULL DEFAULT 0,
  date         TEXT NOT NULL DEFAULT '',
  payment_mode TEXT NOT NULL DEFAULT 'bank',
  data         TEXT NOT NULL,
  inserted_at  INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS idx_incomes_date ON incomes(date);
CREATE INDEX IF NOT EXISTS idx_incomes_category ON incomes(category);

CREATE TABLE IF NOT EXISTS interests (
  id          TEXT PRIMARY KEY,
  person_name TEXT NOT NULL DEFAULT '',
  phone       TEXT NOT NULL DEFAULT '',
  direction   TEXT NOT NULL DEFAULT 'given',
  principal   REAL NOT NULL DEFAULT 0,
  date_given  TEXT NOT NULL DEFAULT '',
  status      TEXT NOT NULL DEFAULT 'active',
  data        TEXT NOT NULL,
  inserted_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS idx_interests_status ON interests(status);
CREATE INDEX IF NOT EXISTS idx_interests_person ON interests(person_name);
CREATE INDEX IF NOT EXISTS idx_interests_date ON interests(date_given);

CREATE TABLE IF NOT EXISTS lends (
  id          TEXT PRIMARY KEY,
  person_name TEXT NOT NULL DEFAULT '',
  phone       TEXT NOT NULL DEFAULT '',
  direction   TEXT NOT NULL DEFAULT 'lent',
  amount      REAL NOT NULL DEFAULT 0,
  date        TEXT NOT NULL DEFAULT '',
  status      TEXT NOT NULL DEFAULT 'pending',
  data        TEXT NOT NULL,
  inserted_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS idx_lends_status ON lends(status);
CREATE INDEX IF NOT EXISTS idx_lends_person ON lends(person_name);
CREATE INDEX IF NOT EXISTS idx_lends_date ON lends(date);

CREATE TABLE IF NOT EXISTS chitts (
  id          TEXT PRIMARY KEY,
  title       TEXT NOT NULL DEFAULT '',
  amount      REAL NOT NULL DEFAULT 0,
  date        TEXT NOT NULL DEFAULT '',
  status      TEXT NOT NULL DEFAULT 'pending',
  data        TEXT NOT NULL,
  inserted_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS idx_chitts_status ON chitts(status);
CREATE INDEX IF NOT EXISTS idx_chitts_date ON chitts(date);
