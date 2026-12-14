import { Hono } from "hono";
import { cors } from "hono/cors";
import type { Bindings, EncryptedVaultRecord } from "./types";
import { authenticateUser, verifySessionToken } from "./auth";
import * as db from "./db";

const app = new Hono<{ Bindings: Bindings; Variables: { vaultId: string } }>();

app.use("*", async (c, next) => {
  const allowed = (c.env.ALLOWED_ORIGINS ?? "*").split(",").map((s) => s.trim());
  const corsMiddleware = cors({
    origin: allowed.includes("*") ? "*" : allowed,
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization"],
  });
  return corsMiddleware(c, next);
});

app.get("/", (c) => c.json({ ok: true, service: "trackmyrupee-api", encrypted: true }));

// ---------------- Auth (No user info stored in D1) ----------------

app.post("/api/auth/login", async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as { phone?: string; pin?: string };
  const phone = (body.phone ?? "").toString().trim();
  const pin = (body.pin ?? "").toString().trim();

  if (!phone || !pin) {
    return c.json({ error: "Mobile number and 4-digit PIN are required." }, 400);
  }

  const session = await authenticateUser(c.env, phone, pin);
  if (!session) {
    return c.json({ error: "Invalid mobile number or PIN." }, 401);
  }

  // Returns ONLY signed session token + opaque vaultId/salt.
  // No mobile number, PIN, or user profile is persisted in D1.
  return c.json(session);
});

// ---------------- Protected Encrypted Vault Routes ----------------

app.use("/api/vault/*", async (c, next) => {
  const session = await verifySessionToken(c.env, c.req.header("Authorization"));
  if (!session) {
    return c.json({ error: "Unauthorized. Please sign in." }, 401);
  }
  c.set("vaultId", session.vaultId);
  return next();
});

app.use("/api/vault", async (c, next) => {
  const session = await verifySessionToken(c.env, c.req.header("Authorization"));
  if (!session) {
    return c.json({ error: "Unauthorized. Please sign in." }, 401);
  }
  c.set("vaultId", session.vaultId);
  return next();
});

app.get("/api/vault", async (c) => {
  const vaultId = c.get("vaultId");
  const record = await db.getVault(c.env.DB, vaultId);
  if (!record) {
    return c.json({ vaultId, empty: true });
  }
  return c.json(record);
});

app.put("/api/vault", async (c) => {
  const vaultId = c.get("vaultId");
  const body = (await c.req.json().catch(() => ({}))) as Partial<EncryptedVaultRecord>;
  const iv = typeof body.iv === "string" ? body.iv.trim() : "";
  const ciphertext = typeof body.ciphertext === "string" ? body.ciphertext.trim() : "";

  if (!iv || !ciphertext) {
    return c.json({ error: "Encrypted payload (iv and ciphertext) is required." }, 400);
  }

  const saved = await db.upsertVault(c.env.DB, {
    vaultId,
    iv,
    ciphertext,
    version: typeof body.version === "number" ? body.version : 1,
    updatedAt: typeof body.updatedAt === "string" ? body.updatedAt : new Date().toISOString(),
  });

  return c.json(saved);
});

app.delete("/api/vault", async (c) => {
  const vaultId = c.get("vaultId");
  await db.deleteVault(c.env.DB, vaultId);
  return c.json({ ok: true });
});

export default app;
