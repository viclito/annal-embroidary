"use server";

import { eq } from "drizzle-orm";
import { revalidatePath, updateTag } from "next/cache";
import { db } from "@/db";
import { reviews } from "@/db/schema";
import { isAdminAuthenticated } from "@/lib/auth";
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
}

export async function createReviewAction(
  formData: FormData
): Promise<ReviewActionResult> {
  if (!(await isAdminAuthenticated())) {
    return { ok: false, error: "Session expired. Please sign in again." };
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
  if (!(await isAdminAuthenticated())) {
    return { ok: false, error: "Session expired. Please sign in again." };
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
  if (!(await isAdminAuthenticated())) {
    return { ok: false, error: "Session expired. Please sign in again." };
  }

  await db.delete(reviews).where(eq(reviews.id, id));
  invalidateReviews();
  return { ok: true };
}
