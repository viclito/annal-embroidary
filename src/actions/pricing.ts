"use server";

import { eq } from "drizzle-orm";
import { revalidatePath, updateTag } from "next/cache";
import { db } from "@/db";
import { pricingItems } from "@/db/schema";
import { requireAdminPermission } from "@/lib/auth";
import { PRICING_CACHE_TAG } from "@/lib/pricing";
import { pricingItemSchema } from "@/lib/validations";

export interface PricingActionResult {
  ok: boolean;
  error?: string;
}

async function requireAdmin(): Promise<boolean> {
  return (await requireAdminPermission("prices")) !== null;
}

function invalidatePricingCache() {
  updateTag(PRICING_CACHE_TAG);
  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/admin/prices");
}

export async function updatePricingItemAction(
  id: number,
  formData: FormData
): Promise<PricingActionResult> {
  if (!(await requireAdmin())) {
    return { ok: false, error: "Session expired. Please sign in again." };
  }

  const parsed = pricingItemSchema.safeParse({
    category: formData.get("category"),
    workName: formData.get("workName"),
    startingPrice: formData.get("startingPrice"),
    priceUnit: formData.get("priceUnit"),
    notes: formData.get("notes") ?? "",
    sortOrder: formData.get("sortOrder") ?? 0,
  });

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  await db
    .update(pricingItems)
    .set({
      ...parsed.data,
      updatedAt: new Date(),
    })
    .where(eq(pricingItems.id, id));

  invalidatePricingCache();
  return { ok: true };
}

export async function createPricingItemAction(
  formData: FormData
): Promise<PricingActionResult> {
  if (!(await requireAdmin())) {
    return { ok: false, error: "Session expired. Please sign in again." };
  }

  const parsed = pricingItemSchema.safeParse({
    category: formData.get("category"),
    workName: formData.get("workName"),
    startingPrice: formData.get("startingPrice"),
    priceUnit: formData.get("priceUnit"),
    notes: formData.get("notes") ?? "",
    sortOrder: formData.get("sortOrder") ?? 50,
  });

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  await db.insert(pricingItems).values({
    ...parsed.data,
    isActive: true,
  });

  invalidatePricingCache();
  return { ok: true };
}

export async function togglePricingItemAction(
  id: number,
  nextActive: boolean
): Promise<PricingActionResult> {
  if (!(await requireAdmin())) {
    return { ok: false, error: "Session expired. Please sign in again." };
  }

  await db
    .update(pricingItems)
    .set({ isActive: nextActive, updatedAt: new Date() })
    .where(eq(pricingItems.id, id));

  invalidatePricingCache();
  return { ok: true };
}

export async function deletePricingItemAction(
  id: number
): Promise<PricingActionResult> {
  if (!(await requireAdmin())) {
    return { ok: false, error: "Session expired. Please sign in again." };
  }

  await db.delete(pricingItems).where(eq(pricingItems.id, id));

  invalidatePricingCache();
  return { ok: true };
}
