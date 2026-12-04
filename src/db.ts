import type {
  ChittReminder,
  Expense,
  Income,
  InterestEntry,
  LendEntry,
  TrackMyRupeeStore,
} from "./types";

type TableName = "expenses" | "incomes" | "interests" | "lends" | "chitts";

async function listJsonTable<T>(db: D1Database, table: TableName): Promise<T[]> {
  const { results } = await db
    .prepare(`SELECT data FROM ${table} ORDER BY inserted_at DESC, rowid DESC`)
    .all<{ data: string }>();
  return results.map((r) => JSON.parse(r.data) as T);
}

async function getJsonRow<T>(db: D1Database, table: TableName, id: string): Promise<T | null> {
  const row = await db
    .prepare(`SELECT data FROM ${table} WHERE id = ?`)
    .bind(id)
    .first<{ data: string }>();
  return row ? (JSON.parse(row.data) as T) : null;
}

async function deleteJsonRow(db: D1Database, table: TableName, id: string): Promise<boolean> {
  const res = await db.prepare(`DELETE FROM ${table} WHERE id = ?`).bind(id).run();
  return (res.meta.changes ?? 0) > 0;
}

// ---------- Expenses ----------

export const listExpenses = (db: D1Database) => listJsonTable<Expense>(db, "expenses");
export const getExpense = (db: D1Database, id: string) => getJsonRow<Expense>(db, "expenses", id);
export const deleteExpense = (db: D1Database, id: string) => deleteJsonRow(db, "expenses", id);

export async function insertExpense(db: D1Database, item: Expense): Promise<void> {
  await db
    .prepare(
      `INSERT INTO expenses (id, title, category, amount, date, payment_mode, data)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(item.id, item.title, item.category, item.amount, item.date, item.paymentMode, JSON.stringify(item))
    .run();
}

export async function updateExpense(db: D1Database, id: string, patch: Partial<Expense>): Promise<Expense | null> {
  const existing = await getExpense(db, id);
  if (!existing) return null;
  const merged: Expense = { ...existing, ...patch, id: existing.id, updatedAt: new Date().toISOString() };
  await db
    .prepare(
      `UPDATE expenses SET title = ?, category = ?, amount = ?, date = ?, payment_mode = ?, data = ? WHERE id = ?`
    )
    .bind(merged.title, merged.category, merged.amount, merged.date, merged.paymentMode, JSON.stringify(merged), id)
    .run();
  return merged;
}

// ---------- Incomes ----------

export const listIncomes = (db: D1Database) => listJsonTable<Income>(db, "incomes");
export const getIncome = (db: D1Database, id: string) => getJsonRow<Income>(db, "incomes", id);
export const deleteIncome = (db: D1Database, id: string) => deleteJsonRow(db, "incomes", id);

export async function insertIncome(db: D1Database, item: Income): Promise<void> {
  await db
    .prepare(
      `INSERT INTO incomes (id, source, category, amount, date, payment_mode, data)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(item.id, item.source, item.category, item.amount, item.date, item.paymentMode, JSON.stringify(item))
    .run();
}

export async function updateIncome(db: D1Database, id: string, patch: Partial<Income>): Promise<Income | null> {
  const existing = await getIncome(db, id);
  if (!existing) return null;
  const merged: Income = { ...existing, ...patch, id: existing.id, updatedAt: new Date().toISOString() };
  await db
    .prepare(
      `UPDATE incomes SET source = ?, category = ?, amount = ?, date = ?, payment_mode = ?, data = ? WHERE id = ?`
    )
    .bind(merged.source, merged.category, merged.amount, merged.date, merged.paymentMode, JSON.stringify(merged), id)
    .run();
  return merged;
}

// ---------- Interests ----------

export const listInterests = (db: D1Database) => listJsonTable<InterestEntry>(db, "interests");
export const getInterest = (db: D1Database, id: string) => getJsonRow<InterestEntry>(db, "interests", id);
export const deleteInterest = (db: D1Database, id: string) => deleteJsonRow(db, "interests", id);

export async function insertInterest(db: D1Database, item: InterestEntry): Promise<void> {
  await db
    .prepare(
      `INSERT INTO interests (id, person_name, phone, direction, principal, date_given, status, data)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      item.id,
      item.personName,
      item.phone ?? "",
      item.direction,
      item.principal,
      item.dateGiven,
      item.status,
      JSON.stringify(item)
    )
    .run();
}

export async function updateInterest(
  db: D1Database,
  id: string,
  patch: Partial<InterestEntry>
): Promise<InterestEntry | null> {
  const existing = await getInterest(db, id);
  if (!existing) return null;
  const merged: InterestEntry = { ...existing, ...patch, id: existing.id, updatedAt: new Date().toISOString() };
  await db
    .prepare(
      `UPDATE interests
       SET person_name = ?, phone = ?, direction = ?, principal = ?, date_given = ?, status = ?, data = ?
       WHERE id = ?`
    )
    .bind(
      merged.personName,
      merged.phone ?? "",
      merged.direction,
      merged.principal,
      merged.dateGiven,
      merged.status,
      JSON.stringify(merged),
      id
    )
    .run();
  return merged;
}

// ---------- Lends / Borrow ----------

export const listLends = (db: D1Database) => listJsonTable<LendEntry>(db, "lends");
export const getLend = (db: D1Database, id: string) => getJsonRow<LendEntry>(db, "lends", id);
export const deleteLend = (db: D1Database, id: string) => deleteJsonRow(db, "lends", id);

export async function insertLend(db: D1Database, item: LendEntry): Promise<void> {
  await db
    .prepare(
      `INSERT INTO lends (id, person_name, phone, direction, amount, date, status, data)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      item.id,
      item.personName,
      item.phone ?? "",
      item.direction,
      item.amount,
      item.date,
      item.status,
      JSON.stringify(item)
    )
    .run();
}

export async function updateLend(db: D1Database, id: string, patch: Partial<LendEntry>): Promise<LendEntry | null> {
  const existing = await getLend(db, id);
  if (!existing) return null;
  const merged: LendEntry = { ...existing, ...patch, id: existing.id, updatedAt: new Date().toISOString() };
  await db
    .prepare(
      `UPDATE lends
       SET person_name = ?, phone = ?, direction = ?, amount = ?, date = ?, status = ?, data = ?
       WHERE id = ?`
    )
    .bind(
      merged.personName,
      merged.phone ?? "",
      merged.direction,
      merged.amount,
      merged.date,
      merged.status,
      JSON.stringify(merged),
      id
    )
    .run();
  return merged;
}

// ---------- Chitts ----------

export const listChitts = (db: D1Database) => listJsonTable<ChittReminder>(db, "chitts");
export const getChitt = (db: D1Database, id: string) => getJsonRow<ChittReminder>(db, "chitts", id);
export const deleteChitt = (db: D1Database, id: string) => deleteJsonRow(db, "chitts", id);

export async function insertChitt(db: D1Database, item: ChittReminder): Promise<void> {
  await db
    .prepare(
      `INSERT INTO chitts (id, title, amount, date, status, data)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .bind(item.id, item.title, item.amount, item.date, item.status, JSON.stringify(item))
    .run();
}

export async function updateChitt(
  db: D1Database,
  id: string,
  patch: Partial<ChittReminder>
): Promise<ChittReminder | null> {
  const existing = await getChitt(db, id);
  if (!existing) return null;
  const merged: ChittReminder = { ...existing, ...patch, id: existing.id, updatedAt: new Date().toISOString() };
  await db
    .prepare(`UPDATE chitts SET title = ?, amount = ?, date = ?, status = ?, data = ? WHERE id = ?`)
    .bind(merged.title, merged.amount, merged.date, merged.status, JSON.stringify(merged), id)
    .run();
  return merged;
}

// ---------- Full Store Sync / Clear ----------

export async function getFullStore(db: D1Database): Promise<TrackMyRupeeStore> {
  const [expenses, incomes, interests, lends, chitts] = await Promise.all([
    listExpenses(db),
    listIncomes(db),
    listInterests(db),
    listLends(db),
    listChitts(db),
  ]);
  return { expenses, incomes, interests, lends, chitts };
}

export async function clearAllTables(db: D1Database): Promise<void> {
  await db.batch([
    db.prepare("DELETE FROM expenses"),
    db.prepare("DELETE FROM incomes"),
    db.prepare("DELETE FROM interests"),
    db.prepare("DELETE FROM lends"),
    db.prepare("DELETE FROM chitts"),
  ]);
}

export async function replaceFullStore(db: D1Database, store: TrackMyRupeeStore): Promise<void> {
  await clearAllTables(db);
  const stmts: D1PreparedStatement[] = [];
  for (const e of store.expenses) {
    stmts.push(
      db
        .prepare(
          `INSERT INTO expenses (id, title, category, amount, date, payment_mode, data) VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(e.id, e.title, e.category, e.amount, e.date, e.paymentMode, JSON.stringify(e))
    );
  }
  for (const i of store.incomes) {
    stmts.push(
      db
        .prepare(
          `INSERT INTO incomes (id, source, category, amount, date, payment_mode, data) VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(i.id, i.source, i.category, i.amount, i.date, i.paymentMode, JSON.stringify(i))
    );
  }
  for (const entry of store.interests) {
    stmts.push(
      db
        .prepare(
          `INSERT INTO interests (id, person_name, phone, direction, principal, date_given, status, data) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          entry.id,
          entry.personName,
          entry.phone ?? "",
          entry.direction,
          entry.principal,
          entry.dateGiven,
          entry.status,
          JSON.stringify(entry)
        )
    );
  }
  for (const l of store.lends) {
    stmts.push(
      db
        .prepare(
          `INSERT INTO lends (id, person_name, phone, direction, amount, date, status, data) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(l.id, l.personName, l.phone ?? "", l.direction, l.amount, l.date, l.status, JSON.stringify(l))
    );
  }
  for (const c of store.chitts) {
    stmts.push(
      db
        .prepare(`INSERT INTO chitts (id, title, amount, date, status, data) VALUES (?, ?, ?, ?, ?, ?)`)
        .bind(c.id, c.title, c.amount, c.date, c.status, JSON.stringify(c))
    );
  }
  if (stmts.length > 0) {
    await db.batch(stmts);
  }
}
