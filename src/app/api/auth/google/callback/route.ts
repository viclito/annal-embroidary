import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { adminUsers } from "@/db/schema";
import { ALL_ADMIN_PERMISSIONS } from "@/lib/admin-roles";
import {
  clearAdminSessionCookie,
  clearAuthNoticeCookie,
  createAdminSessionCookie,
  setAuthNoticeCookie,
  SUPER_ADMIN_EMAIL,
  verifyAndConsumeOAuthState,
} from "@/lib/auth";

interface GoogleTokenResponse {
  access_token?: string;
  error?: string;
}

interface GoogleUserInfo {
  sub?: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
}

function getRequestOrigin(request: Request): string {
  const forwardedHost = request.headers.get("x-forwarded-host");
  const forwardedProto = request.headers.get("x-forwarded-proto") ?? "https";
  if (forwardedHost) {
    return `${forwardedProto}://${forwardedHost}`;
  }
  return new URL(request.url).origin;
}

async function redirectWithError(origin: string, message: string) {
  await clearAdminSessionCookie();
  await setAuthNoticeCookie({ status: "error", message });
  return NextResponse.redirect(new URL("/admin", origin));
}

export async function GET(request: Request) {
  const origin = getRequestOrigin(request);
  const url = new URL(request.url);

  const oauthError = url.searchParams.get("error");
  if (oauthError) {
    return redirectWithError(
      origin,
      oauthError === "access_denied"
        ? "Google sign-in was cancelled."
        : "Google sign-in failed. Please try again."
    );
  }

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  const validState = await verifyAndConsumeOAuthState(state);
  if (!validState || !code) {
    return redirectWithError(
      origin,
      "Invalid or expired sign-in session. Please try again."
    );
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return redirectWithError(
      origin,
      "Google OAuth credentials are missing on the server."
    );
  }

  try {
    const redirectUri = `${origin}/api/auth/google/callback`;
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    const tokenData = (await tokenRes.json()) as GoogleTokenResponse;
    if (!tokenRes.ok || !tokenData.access_token) {
      return redirectWithError(
        origin,
        "Unable to verify Google authorization code. Please try again."
      );
    }

    const userRes = await fetch(
      "https://openidconnect.googleapis.com/v1/userinfo",
      {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
        },
      }
    );

    const profile = (await userRes.json()) as GoogleUserInfo;
    if (!userRes.ok || !profile.email || !profile.email_verified) {
      return redirectWithError(
        origin,
        "Your Google account must have a verified email address."
      );
    }

    const email = profile.email.trim().toLowerCase();
    const name = (profile.name ?? email.split("@")[0] ?? "Admin").trim();
    const avatarUrl = (profile.picture ?? "").trim();
    const googleSub = (profile.sub ?? "").trim();
    const now = new Date();

    const existingRows = await db
      .select()
      .from(adminUsers)
      .where(eq(adminUsers.email, email))
      .limit(1);
    const existing = existingRows[0];

    // Super admin always gets full access immediately
    if (email === SUPER_ADMIN_EMAIL) {
      let userId: number;
      if (existing) {
        await db
          .update(adminUsers)
          .set({
            name,
            avatarUrl,
            googleSub,
            status: "approved",
            isSuperAdmin: true,
            roleLabel: "Super Admin",
            permissions: [...ALL_ADMIN_PERMISSIONS],
            lastLoginAt: now,
          })
          .where(eq(adminUsers.id, existing.id));
        userId = existing.id;
      } else {
        const inserted = await db
          .insert(adminUsers)
          .values({
            email,
            name,
            avatarUrl,
            googleSub,
            status: "approved",
            isSuperAdmin: true,
            roleLabel: "Super Admin",
            permissions: [...ALL_ADMIN_PERMISSIONS],
            reviewedAt: now,
            reviewedBy: email,
            lastLoginAt: now,
          })
          .returning({ id: adminUsers.id });
        userId = inserted[0].id;
      }

      await clearAuthNoticeCookie();
      await createAdminSessionCookie(userId, email);
      return NextResponse.redirect(new URL("/admin", origin));
    }

    // Non-super-admin accounts require Super Admin approval
    if (!existing) {
      await db.insert(adminUsers).values({
        email,
        name,
        avatarUrl,
        googleSub,
        status: "pending",
        isSuperAdmin: false,
        roleLabel: "Pending Approval",
        permissions: [],
        requestedAt: now,
      });

      await clearAdminSessionCookie();
      await setAuthNoticeCookie({
        status: "pending",
        email,
        name,
        avatarUrl,
      });
      return NextResponse.redirect(new URL("/admin", origin));
    }

    if (existing.status === "approved") {
      await db
        .update(adminUsers)
        .set({
          name,
          avatarUrl,
          googleSub,
          lastLoginAt: now,
        })
        .where(eq(adminUsers.id, existing.id));

      await clearAuthNoticeCookie();
      await createAdminSessionCookie(existing.id, email);
      return NextResponse.redirect(new URL("/admin", origin));
    }

    // Pending or Declined
    await db
      .update(adminUsers)
      .set({
        name,
        avatarUrl,
        googleSub,
      })
      .where(eq(adminUsers.id, existing.id));

    await clearAdminSessionCookie();
    await setAuthNoticeCookie({
      status: existing.status === "declined" ? "declined" : "pending",
      email,
      name,
      avatarUrl,
    });
    return NextResponse.redirect(new URL("/admin", origin));
  } catch (error) {
    console.error("Google OAuth callback failed:", error);
    return redirectWithError(
      origin,
      "Unable to complete Google sign-in right now. Please try again."
    );
  }
}
