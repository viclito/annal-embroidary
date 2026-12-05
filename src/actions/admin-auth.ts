"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { adminUsers } from "@/db/schema";
import {
  clearAdminSessionCookie,
  clearAuthNoticeCookie,
  createAdminSessionCookie,
  getVerifiedNoticeEmailForActivation,
} from "@/lib/auth";

export async function logoutAdminAction(): Promise<void> {
  await clearAdminSessionCookie();
  await clearAuthNoticeCookie();
  revalidatePath("/admin", "layout");
}

export async function clearAuthNoticeAction(): Promise<void> {
  await clearAuthNoticeCookie();
  revalidatePath("/admin", "layout");
}

export async function activateApprovedNoticeAction(): Promise<{
  ok: boolean;
  error?: string;
}> {
  const verified = await getVerifiedNoticeEmailForActivation();
  if (!verified) {
    return {
      ok: false,
      error: "Approval not confirmed yet. Please sign in with Google again.",
    };
  }

  await db
    .update(adminUsers)
    .set({ lastLoginAt: new Date() })
    .where(eq(adminUsers.id, verified.id));

  await clearAuthNoticeCookie();
  await createAdminSessionCookie(verified.id, verified.email);
  revalidatePath("/admin", "layout");
  return { ok: true };
}
