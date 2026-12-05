"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { adminUsers, type AdminPermission } from "@/db/schema";
import { ALL_ADMIN_PERMISSIONS } from "@/lib/admin-roles";
import { requireSuperAdmin, SUPER_ADMIN_EMAIL } from "@/lib/auth";

export interface TeamActionResult {
  ok: boolean;
  error?: string;
}

const permissionEnum = z.enum(
  ALL_ADMIN_PERMISSIONS as [AdminPermission, ...AdminPermission[]]
);

const roleAssignmentSchema = z.object({
  userId: z.coerce.number().int().positive(),
  roleLabel: z.string().trim().min(2, "Role title is required").max(40),
  permissions: z
    .array(permissionEnum)
    .min(1, "Select at least one permission for this admin"),
});

export async function approveAdminUserAction(
  userId: number,
  roleLabel: string,
  permissions: AdminPermission[]
): Promise<TeamActionResult> {
  const superAdmin = await requireSuperAdmin();
  if (!superAdmin) {
    return { ok: false, error: "Only the Super Admin can approve admins." };
  }

  const parsed = roleAssignmentSchema.safeParse({
    userId,
    roleLabel,
    permissions,
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid role assignment.",
    };
  }

  const rows = await db
    .select()
    .from(adminUsers)
    .where(eq(adminUsers.id, parsed.data.userId))
    .limit(1);
  const target = rows[0];
  if (!target) {
    return { ok: false, error: "Admin account not found." };
  }
  if (target.isSuperAdmin || target.email.toLowerCase() === SUPER_ADMIN_EMAIL) {
    return { ok: false, error: "Super Admin permissions cannot be altered." };
  }

  await db
    .update(adminUsers)
    .set({
      status: "approved",
      roleLabel: parsed.data.roleLabel,
      permissions: parsed.data.permissions,
      reviewedAt: new Date(),
      reviewedBy: superAdmin.email,
    })
    .where(eq(adminUsers.id, target.id));

  revalidatePath("/admin", "layout");
  revalidatePath("/admin/team");
  return { ok: true };
}

export async function updateAdminRoleAction(
  userId: number,
  roleLabel: string,
  permissions: AdminPermission[]
): Promise<TeamActionResult> {
  return approveAdminUserAction(userId, roleLabel, permissions);
}

export async function declineAdminUserAction(
  userId: number
): Promise<TeamActionResult> {
  const superAdmin = await requireSuperAdmin();
  if (!superAdmin) {
    return { ok: false, error: "Only the Super Admin can decline requests." };
  }

  const rows = await db
    .select()
    .from(adminUsers)
    .where(eq(adminUsers.id, userId))
    .limit(1);
  const target = rows[0];
  if (!target) {
    return { ok: false, error: "Admin account not found." };
  }
  if (target.isSuperAdmin || target.email.toLowerCase() === SUPER_ADMIN_EMAIL) {
    return { ok: false, error: "Cannot decline the Super Admin account." };
  }

  await db
    .update(adminUsers)
    .set({
      status: "declined",
      roleLabel: "Declined",
      permissions: [],
      reviewedAt: new Date(),
      reviewedBy: superAdmin.email,
    })
    .where(eq(adminUsers.id, target.id));

  revalidatePath("/admin", "layout");
  revalidatePath("/admin/team");
  return { ok: true };
}

export async function deleteAdminUserAction(
  userId: number
): Promise<TeamActionResult> {
  const superAdmin = await requireSuperAdmin();
  if (!superAdmin) {
    return { ok: false, error: "Only the Super Admin can remove accounts." };
  }

  const rows = await db
    .select()
    .from(adminUsers)
    .where(eq(adminUsers.id, userId))
    .limit(1);
  const target = rows[0];
  if (!target) {
    return { ok: false, error: "Admin account not found." };
  }
  if (target.isSuperAdmin || target.email.toLowerCase() === SUPER_ADMIN_EMAIL) {
    return { ok: false, error: "Cannot delete the Super Admin account." };
  }

  await db.delete(adminUsers).where(eq(adminUsers.id, target.id));
  revalidatePath("/admin", "layout");
  revalidatePath("/admin/team");
  return { ok: true };
}
