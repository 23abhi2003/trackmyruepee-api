import { Hono } from "hono";
import { cors } from "hono/cors";
import type {
  Bindings,
  ChittReminder,
  Expense,
  Income,
  InterestEntry,
  LendEntry,
  TrackMyRupeeStore,
} from "./types";
import * as db from "./db";

const app = new Hono<{ Bindings: Bindings }>();

function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

app.use("*", async (c, next) => {
  const allowed = (c.env.ALLOWED_ORIGINS ?? "*").split(",").map((s) => s.trim());
  const corsMiddleware = cors({
    origin: allowed.includes("*") ? "*" : allowed,
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type"],
  });
  return corsMiddleware(c, next);
});

app.get("/", (c) => c.json({ ok: true, service: "trackmyrupee-api" }));

// ---------------- full store ----------------

app.get("/api/store", async (c) => {
  const store = await db.getFullStore(c.env.DB);
  return c.json(store);
});

app.put("/api/store", async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as Partial<TrackMyRupeeStore>;
  const store: TrackMyRupeeStore = {
    expenses: Array.isArray(body.expenses) ? body.expenses : [],
    incomes: Array.isArray(body.incomes) ? body.incomes : [],
    interests: Array.isArray(body.interests) ? body.interests : [],
    lends: Array.isArray(body.lends) ? body.lends : [],
    chitts: Array.isArray(body.chitts) ? body.chitts : [],
  };
  await db.replaceFullStore(c.env.DB, store);
  return c.json(store);
});

app.delete("/api/store", async (c) => {
  await db.clearAllTables(c.env.DB);
  return c.json({ ok: true });
});

// ---------------- expenses (spendings) ----------------

app.get("/api/expenses", async (c) => {
  return c.json(await db.listExpenses(c.env.DB));
});

app.get("/api/expenses/:id", async (c) => {
  const item = await db.getExpense(c.env.DB, c.req.param("id"));
  return item ? c.json(item) : c.json({ error: "Expense not found" }, 404);
});

app.post("/api/expenses", async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as Partial<Expense>;
  const now = new Date().toISOString();
  const item: Expense = {
    id: body.id?.trim() || uid("exp"),
    title: (body.title ?? "").trim(),
    category: body.category ?? "others",
    amount: Number(body.amount) || 0,
    date: body.date || todayISO(),
    paymentMode: body.paymentMode ?? "upi",
    notes: body.notes?.trim() || undefined,
    createdAt: body.createdAt || now,
    updatedAt: now,
  };
  if (!item.title || item.amount <= 0) {
    return c.json({ error: "Title and positive amount are required." }, 400);
  }
  await db.insertExpense(c.env.DB, item);
  return c.json(item, 201);
});

app.put("/api/expenses/:id", async (c) => {
  const patch = (await c.req.json().catch(() => ({}))) as Partial<Expense>;
  const updated = await db.updateExpense(c.env.DB, c.req.param("id"), patch);
  return updated ? c.json(updated) : c.json({ error: "Expense not found" }, 404);
});

app.delete("/api/expenses/:id", async (c) => {
  const deleted = await db.deleteExpense(c.env.DB, c.req.param("id"));
  return deleted ? c.json({ ok: true }) : c.json({ error: "Expense not found" }, 404);
});

// ---------------- incomes (incoming) ----------------

app.get("/api/incomes", async (c) => {
  return c.json(await db.listIncomes(c.env.DB));
});

app.get("/api/incomes/:id", async (c) => {
  const item = await db.getIncome(c.env.DB, c.req.param("id"));
  return item ? c.json(item) : c.json({ error: "Income not found" }, 404);
});

app.post("/api/incomes", async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as Partial<Income>;
  const now = new Date().toISOString();
  const item: Income = {
    id: body.id?.trim() || uid("inc"),
    source: (body.source ?? "").trim(),
    category: body.category ?? "others",
    amount: Number(body.amount) || 0,
    date: body.date || todayISO(),
    paymentMode: body.paymentMode ?? "bank",
    notes: body.notes?.trim() || undefined,
    createdAt: body.createdAt || now,
    updatedAt: now,
  };
  if (!item.source || item.amount <= 0) {
    return c.json({ error: "Source and positive amount are required." }, 400);
  }
  await db.insertIncome(c.env.DB, item);
  return c.json(item, 201);
});

app.put("/api/incomes/:id", async (c) => {
  const patch = (await c.req.json().catch(() => ({}))) as Partial<Income>;
  const updated = await db.updateIncome(c.env.DB, c.req.param("id"), patch);
  return updated ? c.json(updated) : c.json({ error: "Income not found" }, 404);
});

app.delete("/api/incomes/:id", async (c) => {
  const deleted = await db.deleteIncome(c.env.DB, c.req.param("id"));
  return deleted ? c.json({ ok: true }) : c.json({ error: "Income not found" }, 404);
});

// ---------------- interests ----------------

app.get("/api/interests", async (c) => {
  return c.json(await db.listInterests(c.env.DB));
});

app.get("/api/interests/:id", async (c) => {
  const item = await db.getInterest(c.env.DB, c.req.param("id"));
  return item ? c.json(item) : c.json({ error: "Interest entry not found" }, 404);
});

app.post("/api/interests", async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as Partial<InterestEntry>;
  const now = new Date().toISOString();
  const item: InterestEntry = {
    id: body.id?.trim() || uid("int"),
    personName: (body.personName ?? "").trim(),
    phone: body.phone?.trim() || undefined,
    direction: body.direction === "taken" ? "taken" : "given",
    principal: Number(body.principal) || 0,
    rate: Number(body.rate) || 0,
    rateUnit: body.rateUnit === "yearly_percent" ? "yearly_percent" : "monthly_per_100",
    calcType:
      body.calcType === "compound_monthly" || body.calcType === "compound_yearly"
        ? body.calcType
        : "simple",
    dateGiven: body.dateGiven || todayISO(),
    asOfDate: body.asOfDate || undefined,
    customInterestOverride: body.customInterestOverride ?? null,
    notes: body.notes ?? "",
    payments: Array.isArray(body.payments) ? body.payments : [],
    status: body.status === "settled" ? "settled" : "active",
    createdAt: body.createdAt || now,
    updatedAt: now,
  };
  if (!item.personName || item.principal <= 0) {
    return c.json({ error: "Person name and positive principal are required." }, 400);
  }
  await db.insertInterest(c.env.DB, item);
  return c.json(item, 201);
});

app.put("/api/interests/:id", async (c) => {
  const patch = (await c.req.json().catch(() => ({}))) as Partial<InterestEntry>;
  const updated = await db.updateInterest(c.env.DB, c.req.param("id"), patch);
  return updated ? c.json(updated) : c.json({ error: "Interest entry not found" }, 404);
});

app.delete("/api/interests/:id", async (c) => {
  const deleted = await db.deleteInterest(c.env.DB, c.req.param("id"));
  return deleted ? c.json({ ok: true }) : c.json({ error: "Interest entry not found" }, 404);
});

// ---------------- lends / borrow ----------------

app.get("/api/lends", async (c) => {
  return c.json(await db.listLends(c.env.DB));
});

app.get("/api/lends/:id", async (c) => {
  const item = await db.getLend(c.env.DB, c.req.param("id"));
  return item ? c.json(item) : c.json({ error: "Lend entry not found" }, 404);
});

app.post("/api/lends", async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as Partial<LendEntry>;
  const now = new Date().toISOString();
  const item: LendEntry = {
    id: body.id?.trim() || uid("lnd"),
    personName: (body.personName ?? "").trim(),
    phone: body.phone?.trim() || undefined,
    direction: body.direction === "borrowed" ? "borrowed" : "lent",
    amount: Number(body.amount) || 0,
    date: body.date || todayISO(),
    dueDate: body.dueDate || undefined,
    notes: body.notes ?? "",
    payments: Array.isArray(body.payments) ? body.payments : [],
    status: body.status === "settled" ? "settled" : "pending",
    createdAt: body.createdAt || now,
    updatedAt: now,
  };
  if (!item.personName || item.amount <= 0) {
    return c.json({ error: "Person name and positive amount are required." }, 400);
  }
  await db.insertLend(c.env.DB, item);
  return c.json(item, 201);
});

app.put("/api/lends/:id", async (c) => {
  const patch = (await c.req.json().catch(() => ({}))) as Partial<LendEntry>;
  const updated = await db.updateLend(c.env.DB, c.req.param("id"), patch);
  return updated ? c.json(updated) : c.json({ error: "Lend entry not found" }, 404);
});

app.delete("/api/lends/:id", async (c) => {
  const deleted = await db.deleteLend(c.env.DB, c.req.param("id"));
  return deleted ? c.json({ ok: true }) : c.json({ error: "Lend entry not found" }, 404);
});

// ---------------- chitts (date & amount reminders) ----------------

app.get("/api/chitts", async (c) => {
  return c.json(await db.listChitts(c.env.DB));
});

app.get("/api/chitts/:id", async (c) => {
  const item = await db.getChitt(c.env.DB, c.req.param("id"));
  return item ? c.json(item) : c.json({ error: "Chitt reminder not found" }, 404);
});

app.post("/api/chitts", async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as Partial<ChittReminder>;
  const now = new Date().toISOString();
  const item: ChittReminder = {
    id: body.id?.trim() || uid("cht"),
    title: (body.title ?? "").trim() || `Chitt (${body.date || todayISO()})`,
    amount: Number(body.amount) || 0,
    date: body.date || todayISO(),
    note: body.note?.trim() || undefined,
    status: body.status === "paid" ? "paid" : "pending",
    createdAt: body.createdAt || now,
    updatedAt: now,
  };
  if (item.amount <= 0) {
    return c.json({ error: "Positive amount is required." }, 400);
  }
  await db.insertChitt(c.env.DB, item);
  return c.json(item, 201);
});

app.put("/api/chitts/:id", async (c) => {
  const patch = (await c.req.json().catch(() => ({}))) as Partial<ChittReminder>;
  const updated = await db.updateChitt(c.env.DB, c.req.param("id"), patch);
  return updated ? c.json(updated) : c.json({ error: "Chitt reminder not found" }, 404);
});

app.delete("/api/chitts/:id", async (c) => {
  const deleted = await db.deleteChitt(c.env.DB, c.req.param("id"));
  return deleted ? c.json({ ok: true }) : c.json({ error: "Chitt reminder not found" }, 404);
});

export default app;
