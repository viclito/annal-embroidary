import crypto from "node:crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "annal_admin_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

function getSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret) {
    throw new Error("ADMIN_SESSION_SECRET is not configured.");
  }
  return secret;
}

function sha256(value: string): Buffer {
  return crypto.createHash("sha256").update(value).digest();
}

function signPayload(payload: string): string {
  const signature = crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${signature}`;
}

function verifySignedToken(token: string): boolean {
  const lastDot = token.lastIndexOf(".");
  if (lastDot === -1) return false;

  const payload = token.slice(0, lastDot);
  const providedSig = token.slice(lastDot + 1);
  const expectedToken = signPayload(payload);
  const expectedSig = expectedToken.slice(expectedToken.lastIndexOf(".") + 1);

  const a = sha256(providedSig);
  const b = sha256(expectedSig);
  if (!crypto.timingSafeEqual(a, b)) return false;

  const [role, expStr] = payload.split(":");
  const exp = Number(expStr);
  if (role !== "admin" || !Number.isFinite(exp)) return false;
  return Date.now() < exp;
}

export function verifyAdminPin(pin: string): boolean {
  const expectedPin = process.env.ADMIN_PIN;
  if (!expectedPin || !pin) return false;
  return crypto.timingSafeEqual(sha256(pin.trim()), sha256(expectedPin.trim()));
}

export async function createAdminSessionCookie(): Promise<void> {
  const expiresAt = Date.now() + SESSION_MAX_AGE_SECONDS * 1000;
  const token = signPayload(`admin:${expiresAt}`);
  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function clearAdminSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return false;
  return verifySignedToken(token);
}
