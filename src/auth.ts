import type { Bindings } from "./types";

/**
 * Default fallback credentials for the 2 authorized mobile numbers.
 * Override anytime via Cloudflare Worker secrets:
 *   npx wrangler secret put AUTH_SECRET
 *   npx wrangler secret put USER1_PHONE
 *   npx wrangler secret put USER1_PIN
 *   npx wrangler secret put USER2_PHONE
 *   npx wrangler secret put USER2_PIN
 *
 * Notice: Login person information is NEVER written to the D1 database.
 */
const DEFAULT_USER1_PHONE = "9704452180";
const DEFAULT_USER1_PIN = "1982";

const DEFAULT_USER2_PHONE = "7661852181";
const DEFAULT_USER2_PIN = "2003";

const DEFAULT_AUTH_SECRET = "trackmyrupee-local-dev-secret-change-with-wrangler-secret";

const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

const encoder = new TextEncoder();

function normalizePhone(raw: string): string {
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

export interface SessionPayload {
  vaultId: string;
  iat: number;
  exp: number;
}

export async function authenticateUser(
  env: Bindings,
  phoneInput: string,
  pinInput: string
): Promise<{ token: string; vaultId: string; vaultSalt: string; expiresAt: number } | null> {
  const phone = normalizePhone(phoneInput);
  const pin = pinInput.trim();
  if (!phone || !pin) return null;

  const users = [
    {
      phone: normalizePhone(env.USER1_PHONE || DEFAULT_USER1_PHONE),
      pin: (env.USER1_PIN || DEFAULT_USER1_PIN).trim(),
    },
    {
      phone: normalizePhone(env.USER2_PHONE || DEFAULT_USER2_PHONE),
      pin: (env.USER2_PIN || DEFAULT_USER2_PIN).trim(),
    },
  ];

  const matched = users.find((u) => timingSafeEqual(u.phone, phone) && timingSafeEqual(u.pin, pin));
  if (!matched) return null;

  const secret = env.AUTH_SECRET || DEFAULT_AUTH_SECRET;
  const vaultDigest = await hmacBytes(secret, `vault:${matched.phone}`);
  const saltDigest = await hmacBytes(secret, `salt:${matched.phone}`);

  const vaultId = `v_${toHex(vaultDigest).slice(0, 32)}`;
  const vaultSalt = toHex(saltDigest).slice(0, 32);

  const now = Math.floor(Date.now() / 1000);
  const payload: SessionPayload = {
    vaultId,
    iat: now,
    exp: now + TOKEN_TTL_SECONDS,
  };

  const payloadB64 = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const sigBytes = await hmacBytes(secret, payloadB64);
  const token = `${payloadB64}.${toBase64Url(sigBytes)}`;

  return { token, vaultId, vaultSalt, expiresAt: payload.exp * 1000 };
}

export async function verifySessionToken(
  env: Bindings,
  authHeader: string | undefined
): Promise<SessionPayload | null> {
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7).trim();
  const dotIdx = token.indexOf(".");
  if (dotIdx <= 0) return null;

  const payloadB64 = token.slice(0, dotIdx);
  const sigB64 = token.slice(dotIdx + 1);
  const sigBytes = fromBase64Url(sigB64);
  if (!sigBytes) return null;

  const secret = env.AUTH_SECRET || DEFAULT_AUTH_SECRET;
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
    const payload = JSON.parse(new TextDecoder().decode(payloadBytes)) as SessionPayload;
    if (!payload.vaultId || !payload.exp) return null;
    if (Math.floor(Date.now() / 1000) > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}
