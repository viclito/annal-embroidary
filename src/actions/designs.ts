"use server";

import { eq } from "drizzle-orm";
import { revalidatePath, updateTag } from "next/cache";
import { db } from "@/db";
import { designs } from "@/db/schema";
import { requireAdminPermission } from "@/lib/auth";
import { DESIGNS_CACHE_TAG } from "@/lib/orders";
import { designSchema } from "@/lib/validations";

export interface DesignActionResult {
  ok: boolean;
  error?: string;
}

function invalidateDesigns() {
  updateTag(DESIGNS_CACHE_TAG);
  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/admin/designs");
  revalidatePath("/admin/orders");
}

export async function createDesignAction(
  formData: FormData
): Promise<DesignActionResult> {
  if (!(await requireAdminPermission("designs"))) {
    return { ok: false, error: "Permission denied or session expired." };
  }

  const parsed = designSchema.safeParse({
    designCode: formData.get("designCode"),
    title: formData.get("title"),
    category: formData.get("category"),
    imageUrl: formData.get("imageUrl") ?? "",
    threadNotes: formData.get("threadNotes") ?? "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid design details.",
    };
  }

  const existing = await db
    .select({ id: designs.id })
    .from(designs)
    .where(eq(designs.designCode, parsed.data.designCode))
    .limit(1);

  if (existing.length > 0) {
    return {
      ok: false,
      error: `Design code "${parsed.data.designCode}" already exists.`,
    };
  }

  await db.insert(designs).values({
    ...parsed.data,
    isActive: true,
  });

  invalidateDesigns();
  return { ok: true };
}

export async function toggleDesignAction(
  id: number,
  nextActive: boolean
): Promise<DesignActionResult> {
  if (!(await requireAdminPermission("designs"))) {
    return { ok: false, error: "Permission denied or session expired." };
  }

  await db
    .update(designs)
    .set({ isActive: nextActive })
    .where(eq(designs.id, id));

  invalidateDesigns();
  return { ok: true };
}

export async function deleteDesignAction(
  id: number
): Promise<DesignActionResult> {
  if (!(await requireAdminPermission("designs"))) {
    return { ok: false, error: "Permission denied or session expired." };
  }

  await db.delete(designs).where(eq(designs.id, id));
  invalidateDesigns();
  return { ok: true };
}
