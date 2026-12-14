import type { Bindings } from "./types";
import * as db from "./db";

const DEFAULT_AUTH_SECRET = "trackmyrupee-local-dev-secret-change-with-wrangler-secret";
const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

const encoder = new TextEncoder();

export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length > 10 && digits.startsWith("91")) {
    return digits.slice(-10);
  }
  return digits;
}

function timingSafeEqual(a: string, b: string): boolean {
  const ba = encoder.encode(a);
  const bb = encoder.encode(b);
  const len = Math.max(ba.length, bb.length);
  let diff = ba.length ^ bb.length;
  for (let i = 0; i < len; i++) {
    diff |= (ba[i] ?? 0) ^ (bb[i] ?? 0);
  }
  return diff === 0;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str: string): Uint8Array | null {
  try {
    const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

async function hmacBytes(secret: string, message: string): Promise<Uint8Array> {
  const key = await importHmacKey(secret);
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(message));
  return new Uint8Array(sig);
}

async function signPayload(secret: string, payload: unknown): Promise<string> {
  const payloadB64 = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const sigBytes = await hmacBytes(secret, payloadB64);
  return `${payloadB64}.${toBase64Url(sigBytes)}`;
}

async function verifySignedPayload<T>(secret: string, token: string): Promise<T | null> {
  const dotIdx = token.indexOf(".");
  if (dotIdx <= 0) return null;
  const payloadB64 = token.slice(0, dotIdx);
  const sigB64 = token.slice(dotIdx + 1);
  const sigBytes = fromBase64Url(sigB64);
  if (!sigBytes) return null;

  const expectedBytes = await hmacBytes(secret, payloadB64);
  if (sigBytes.length !== expectedBytes.length) return null;

  let diff = 0;
  for (let i = 0; i < sigBytes.length; i++) {
    diff |= sigBytes[i] ^ expectedBytes[i];
  }
  if (diff !== 0) return null;

  const payloadBytes = fromBase64Url(payloadB64);
  if (!payloadBytes) return null;
  try {
    return JSON.parse(new TextDecoder().decode(payloadBytes)) as T;
  } catch {
    return null;
  }
}

async function hashPassword(password: string, saltHex: string): Promise<string> {
  const baseKey = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: encoder.encode(saltHex),
      iterations: 100000,
      hash: "SHA-256",
    },
    baseKey,
    256
  );
  return toHex(new Uint8Array(bits));
}

export interface SessionPayload {
  vaultId: string;
  iat: number;
  exp: number;
}

function getSecret(env: Bindings): string {
  return env.AUTH_SECRET || DEFAULT_AUTH_SECRET;
}

async function hashPhone(secret: string, phone: string): Promise<string> {
  return toHex(await hmacBytes(secret, `phone:${normalizePhone(phone)}`));
}

export async function issueSession(
  secret: string,
  vaultId: string,
  vaultSalt: string
): Promise<{ token: string; vaultId: string; vaultSalt: string; expiresAt: number }> {
  const now = Math.floor(Date.now() / 1000);
  const payload: SessionPayload = {
    vaultId,
    iat: now,
    exp: now + TOKEN_TTL_SECONDS,
  };
  const token = await signPayload(secret, payload);
  return { token, vaultId, vaultSalt, expiresAt: payload.exp * 1000 };
}

export async function authenticateUser(
  env: Bindings,
  phoneInput: string,
  passwordInput: string
): Promise<{ token: string; vaultId: string; vaultSalt: string; expiresAt: number } | null> {
  const phone = normalizePhone(phoneInput);
  const secretInput = passwordInput.trim();
  if (phone.length < 10 || !secretInput) return null;

  const secret = getSecret(env);
  const phoneHash = await hashPhone(secret, phone);

  const account = await db.getAccountByPhoneHash(env.DB, phoneHash);
  if (!account) return null;

  const computedHash = await hashPassword(secretInput, account.passwordSalt);
  if (!timingSafeEqual(computedHash, account.passwordHash)) return null;

  return issueSession(secret, account.vaultId, account.vaultSalt);
}

export async function registerUser(
  env: Bindings,
  phoneInput: string,
  passwordInput: string
): Promise<
  | { ok: false; error: string; status: 400 | 409 }
  | { ok: true; session: { token: string; vaultId: string; vaultSalt: string; expiresAt: number } }
> {
  const phone = normalizePhone(phoneInput);
  if (phone.length < 10) {
    return { ok: false, error: "Enter a valid 10-digit mobile number.", status: 400 };
  }

  const password = passwordInput.trim();
  if (password.length < 4) {
    return { ok: false, error: "Password must be at least 4 characters.", status: 400 };
  }

  const secret = getSecret(env);
  const phoneHash = await hashPhone(secret, phone);

  const existing = await db.getAccountByPhoneHash(env.DB, phoneHash);
  if (existing) {
    return { ok: false, error: "An account with this mobile number already exists. Please sign in.", status: 409 };
  }

  const vaultId = `v_${toHex(crypto.getRandomValues(new Uint8Array(16)))}`;
  const vaultSalt = toHex(crypto.getRandomValues(new Uint8Array(16)));
  const passwordSalt = toHex(crypto.getRandomValues(new Uint8Array(16)));
  const passwordHash = await hashPassword(password, passwordSalt);

  await db.insertAccount(env.DB, {
    vaultId,
    phoneHash,
    vaultSalt,
    passwordSalt,
    passwordHash,
    createdAt: new Date().toISOString(),
  });

  const session = await issueSession(secret, vaultId, vaultSalt);
  return { ok: true, session };
}

export async function verifySessionToken(
  env: Bindings,
  authHeader: string | undefined
): Promise<SessionPayload | null> {
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7).trim();
  const payload = await verifySignedPayload<SessionPayload>(getSecret(env), token);
  if (!payload || !payload.vaultId || !payload.exp) return null;
  if (Math.floor(Date.now() / 1000) > payload.exp) return null;
  return payload;
}
