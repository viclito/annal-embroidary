import { NextResponse } from "next/server";
import { createOAuthStateCookie, setAuthNoticeCookie } from "@/lib/auth";

function getRequestOrigin(request: Request): string {
  const forwardedHost = request.headers.get("x-forwarded-host");
  const forwardedProto = request.headers.get("x-forwarded-proto") ?? "https";
  if (forwardedHost) {
    return `${forwardedProto}://${forwardedHost}`;
  }
  return new URL(request.url).origin;
}

export async function GET(request: Request) {
  const origin = getRequestOrigin(request);
  const clientId = process.env.GOOGLE_CLIENT_ID;

  if (!clientId) {
    await setAuthNoticeCookie({
      status: "error",
      message: "Google Sign-In is not configured on the server.",
    });
    return NextResponse.redirect(new URL("/admin", origin));
  }

  const state = await createOAuthStateCookie();
  const redirectUri = `${origin}/api/auth/callback/google`;

  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", "openid email profile");
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("prompt", "select_account");

  return NextResponse.redirect(authUrl);
}
