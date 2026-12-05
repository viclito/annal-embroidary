"use server";

import { eq } from "drizzle-orm";
import { revalidatePath, updateTag } from "next/cache";
import { db } from "@/db";
import { reviews } from "@/db/schema";
import { requireAdminPermission } from "@/lib/auth";
import { REVIEWS_CACHE_TAG } from "@/lib/orders";
import { reviewSchema } from "@/lib/validations";

export interface ReviewActionResult {
  ok: boolean;
  error?: string;
}

function invalidateReviews() {
  updateTag(REVIEWS_CACHE_TAG);
  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/admin/reviews");
}

export async function createReviewAction(
  formData: FormData
): Promise<ReviewActionResult> {
  if (!(await requireAdminPermission("reviews"))) {
    return { ok: false, error: "Permission denied or session expired." };
  }

  const parsed = reviewSchema.safeParse({
    customerName: formData.get("customerName"),
    garmentType: formData.get("garmentType"),
    rating: formData.get("rating") ?? 5,
    comment: formData.get("comment"),
    photoUrl: formData.get("photoUrl") ?? "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid review details.",
    };
  }

  await db.insert(reviews).values({
    ...parsed.data,
    isActive: true,
  });

  invalidateReviews();
  return { ok: true };
}

export async function toggleReviewAction(
  id: number,
  nextActive: boolean
): Promise<ReviewActionResult> {
  if (!(await requireAdminPermission("reviews"))) {
    return { ok: false, error: "Permission denied or session expired." };
  }

  await db
    .update(reviews)
    .set({ isActive: nextActive })
    .where(eq(reviews.id, id));

  invalidateReviews();
  return { ok: true };
}

export async function deleteReviewAction(
  id: number
): Promise<ReviewActionResult> {
  if (!(await requireAdminPermission("reviews"))) {
    return { ok: false, error: "Permission denied or session expired." };
  }

  await db.delete(reviews).where(eq(reviews.id, id));
  invalidateReviews();
  return { ok: true };
}
