"use server";

import { revalidatePath } from "next/cache";
import {
  clearAdminSessionCookie,
  createAdminSessionCookie,
  verifyAdminPin,
} from "@/lib/auth";

export interface AuthActionState {
  error?: string;
}

export async function loginAdminAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const pin = String(formData.get("pin") ?? "");

  if (!verifyAdminPin(pin)) {
    return { error: "Incorrect PIN. Check ADMIN_PIN in .env.local." };
  }

  await createAdminSessionCookie();
  revalidatePath("/admin");
  return {};
}

export async function logoutAdminAction(): Promise<void> {
  await clearAdminSessionCookie();
  revalidatePath("/admin");
}
