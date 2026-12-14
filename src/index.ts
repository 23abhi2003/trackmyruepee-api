import { Hono } from "hono";
import { cors } from "hono/cors";
import type { Bindings, EncryptedVaultRecord } from "./types";
import {
  authenticateUser,
  createOtpChallenge,
  registerUserWithOtp,
  verifyOtpOnly,
  verifySessionToken,
} from "./auth";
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

// ---------------- Auth (Zero plaintext user info stored in D1) ----------------

app.post("/api/auth/login", async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as { phone?: string; pin?: string; password?: string };
  const phone = (body.phone ?? "").toString().trim();
  const secret = (body.password ?? body.pin ?? "").toString().trim();

  if (!phone || !secret) {
    return c.json({ error: "Mobile number and password/PIN are required." }, 400);
  }

  const session = await authenticateUser(c.env, phone, secret);
  if (!session) {
    return c.json({ error: "Invalid mobile number or password." }, 401);
  }

  return c.json(session);
});

app.post("/api/auth/send-otp", async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as { phone?: string };
  const phone = (body.phone ?? "").toString().trim();

  const res = await createOtpChallenge(c.env, phone);
  if (!res.ok) {
    return c.json({ error: res.error }, res.status);
  }

  // If FAST2SMS_API_KEY is configured and SMS succeeded, don't expose OTP in response.
  // Otherwise return demoOtp so the user can test OTP verification without an SMS gateway.
  return c.json({
    ok: true,
    otpToken: res.otpToken,
    smsSent: res.smsSent,
    ...(res.smsSent ? {} : { demoOtp: res.otpCode }),
  });
});

app.post("/api/auth/verify-otp", async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as {
    phone?: string;
    otp?: string;
    otpToken?: string;
  };
  const check = await verifyOtpOnly(c.env, body.phone ?? "", body.otp ?? "", body.otpToken ?? "");
  if (!check.ok) {
    return c.json({ error: check.error || "Invalid OTP." }, 400);
  }
  return c.json({ ok: true });
});

app.post("/api/auth/register", async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as {
    phone?: string;
    password?: string;
    otp?: string;
    otpToken?: string;
  };
  const res = await registerUserWithOtp(
    c.env,
    body.phone ?? "",
    body.password ?? "",
    body.otp ?? "",
    body.otpToken ?? ""
  );
  if (!res.ok) {
    return c.json({ error: res.error }, res.status);
  }
  return c.json(res.session, 201);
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
