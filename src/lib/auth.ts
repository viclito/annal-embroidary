import { cache } from "react";
import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { db } from "@/db";
import { adminUsers, type AdminPermission } from "@/db/schema";
import { ALL_ADMIN_PERMISSIONS } from "@/lib/admin-roles";

const SESSION_COOKIE_NAME = "annal_admin_session";
const NOTICE_COOKIE_NAME = "annal_auth_notice";
const OAUTH_STATE_COOKIE_NAME = "annal_oauth_state";

const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;
const NOTICE_MAX_AGE_SECONDS = 60 * 60 * 24;
const OAUTH_STATE_MAX_AGE_SECONDS = 60 * 10;

export const SUPER_ADMIN_EMAIL = (
  process.env.SUPER_ADMIN_EMAIL || "annalprincy22@gmail.com"
)
  .trim()
  .toLowerCase();

export interface AdminSessionUser {
  id: number;
  email: string;
  name: string;
  avatarUrl: string;
  isSuperAdmin: boolean;
  roleLabel: string;
  permissions: AdminPermission[];
}

export interface AuthNoticePayload {
  status: "pending" | "declined" | "error";
  email?: string;
  name?: string;
  avatarUrl?: string;
  message?: string;
  exp: number;
}

export interface ResolvedAuthNotice {
  status: "pending" | "declined" | "approved" | "error";
  email?: string;
  name?: string;
  avatarUrl?: string;
  roleLabel?: string;
  message?: string;
}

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

function signJsonPayload(data: object): string {
  const encoded = Buffer.from(JSON.stringify(data), "utf8").toString(
    "base64url"
  );
  const signature = crypto
    .createHmac("sha256", getSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${signature}`;
}

function verifyJsonToken<T extends { exp?: number }>(token: string): T | null {
  const lastDot = token.lastIndexOf(".");
  if (lastDot === -1) return null;

  const encoded = token.slice(0, lastDot);
  const providedSig = token.slice(lastDot + 1);
  const expectedSig = crypto
    .createHmac("sha256", getSecret())
    .update(encoded)
    .digest("base64url");

  const a = sha256(providedSig);
  const b = sha256(expectedSig);
  if (!crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as T;
    if (typeof parsed.exp !== "number" || Date.now() >= parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function normalizePermissions(
  raw: unknown,
  isSuperAdmin: boolean
): AdminPermission[] {
  if (isSuperAdmin) {
    return [...ALL_ADMIN_PERMISSIONS];
  }
  if (!Array.isArray(raw)) return [];
  const allowed = new Set<string>(ALL_ADMIN_PERMISSIONS);
  return raw.filter(
    (item): item is AdminPermission =>
      typeof item === "string" && allowed.has(item)
  );
}

export async function createAdminSessionCookie(
  userId: number,
  email: string
): Promise<void> {
  const expiresAt = Date.now() + SESSION_MAX_AGE_SECONDS * 1000;
  const token = signJsonPayload({
    userId,
    email: email.trim().toLowerCase(),
    exp: expiresAt,
  });
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function clearAdminSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE_NAME);
}

export async function setAuthNoticeCookie(
  notice: Omit<AuthNoticePayload, "exp">
): Promise<void> {
  const token = signJsonPayload({
    ...notice,
    exp: Date.now() + NOTICE_MAX_AGE_SECONDS * 1000,
  });
  const store = await cookies();
  store.set(NOTICE_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: NOTICE_MAX_AGE_SECONDS,
  });
}

export async function clearAuthNoticeCookie(): Promise<void> {
  const store = await cookies();
  store.delete(NOTICE_COOKIE_NAME);
}

export async function createOAuthStateCookie(): Promise<string> {
  const nonce = crypto.randomBytes(24).toString("base64url");
  const token = signJsonPayload({
    nonce,
    exp: Date.now() + OAUTH_STATE_MAX_AGE_SECONDS * 1000,
  });
  const store = await cookies();
  store.set(OAUTH_STATE_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: OAUTH_STATE_MAX_AGE_SECONDS,
  });
  return nonce;
}

export async function verifyAndConsumeOAuthState(
  returnedState: string | null
): Promise<boolean> {
  const store = await cookies();
  const token = store.get(OAUTH_STATE_COOKIE_NAME)?.value;
  store.delete(OAUTH_STATE_COOKIE_NAME);

  if (!token || !returnedState) return false;
  const parsed = verifyJsonToken<{ nonce: string; exp: number }>(token);
  if (!parsed || typeof parsed.nonce !== "string") return false;

  return crypto.timingSafeEqual(
    sha256(returnedState),
    sha256(parsed.nonce)
  );
}

export const getCurrentAdmin = cache(
  async (): Promise<AdminSessionUser | null> => {
    await io();
    const store = await cookies();
    const token = store.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;

    const parsed = verifyJsonToken<{
      userId: number;
      email: string;
      exp: number;
    }>(token);
    if (!parsed || typeof parsed.userId !== "number" || !parsed.email) {
      return null;
    }

    const rows = await db
      .select()
      .from(adminUsers)
      .where(eq(adminUsers.id, parsed.userId))
      .limit(1);

    const user = rows[0];
    if (!user) return null;

    const normalizedEmail = user.email.trim().toLowerCase();
    if (normalizedEmail !== parsed.email.trim().toLowerCase()) {
      return null;
    }

    const isSuper =
      user.isSuperAdmin && normalizedEmail === SUPER_ADMIN_EMAIL;

    if (!isSuper && user.status !== "approved") {
      return null;
    }

    return {
      id: user.id,
      email: normalizedEmail,
      name: user.name || normalizedEmail,
      avatarUrl: user.avatarUrl,
      isSuperAdmin: isSuper,
      roleLabel: isSuper ? "Super Admin" : user.roleLabel || "Admin",
      permissions: normalizePermissions(user.permissions, isSuper),
    };
  }
);

export async function getAuthNotice(): Promise<ResolvedAuthNotice | null> {
  await io();
  const store = await cookies();
  const token = store.get(NOTICE_COOKIE_NAME)?.value;
  if (!token) return null;

  const parsed = verifyJsonToken<AuthNoticePayload>(token);
  if (!parsed) return null;

  if (parsed.status === "error") {
    return {
      status: "error",
      message: parsed.message,
    };
  }

  if (parsed.email) {
    const rows = await db
      .select()
      .from(adminUsers)
      .where(eq(adminUsers.email, parsed.email.trim().toLowerCase()))
      .limit(1);
    const live = rows[0];
    if (live) {
      if (live.status === "approved") {
        return {
          status: "approved",
          email: live.email,
          name: live.name,
          avatarUrl: live.avatarUrl,
          roleLabel: live.roleLabel,
        };
      }
      if (live.status === "declined") {
        return {
          status: "declined",
          email: live.email,
          name: live.name,
          avatarUrl: live.avatarUrl,
        };
      }
      return {
        status: "pending",
        email: live.email,
        name: live.name,
        avatarUrl: live.avatarUrl,
      };
    }
  }

  return {
    status: parsed.status,
    email: parsed.email,
    name: parsed.name,
    avatarUrl: parsed.avatarUrl,
    message: parsed.message,
  };
}

export async function getVerifiedNoticeEmailForActivation(): Promise<{
  id: number;
  email: string;
} | null> {
  const store = await cookies();
  const token = store.get(NOTICE_COOKIE_NAME)?.value;
  if (!token) return null;

  const parsed = verifyJsonToken<AuthNoticePayload>(token);
  if (!parsed?.email) return null;

  const rows = await db
    .select()
    .from(adminUsers)
    .where(eq(adminUsers.email, parsed.email.trim().toLowerCase()))
    .limit(1);
  const live = rows[0];
  if (!live || live.status !== "approved") return null;

  return { id: live.id, email: live.email };
}

export async function isAdminAuthenticated(): Promise<boolean> {
  return (await getCurrentAdmin()) !== null;
}

export async function requireAdminPermission(
  permission?: AdminPermission
): Promise<AdminSessionUser | null> {
  const admin = await getCurrentAdmin();
  if (!admin) return null;
  if (admin.isSuperAdmin) return admin;
  if (permission && !admin.permissions.includes(permission)) {
    return null;
  }
  return admin;
}

export async function requireSuperAdmin(): Promise<AdminSessionUser | null> {
  const admin = await getCurrentAdmin();
  if (!admin || !admin.isSuperAdmin || admin.email !== SUPER_ADMIN_EMAIL) {
    return null;
  }
  return admin;
}
