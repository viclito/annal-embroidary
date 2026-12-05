"use server";

import { eq } from "drizzle-orm";
import { revalidatePath, updateTag } from "next/cache";
import { db } from "@/db";
import { galleryItems } from "@/db/schema";
import { requireAdminPermission } from "@/lib/auth";
import { GALLERY_CACHE_TAG } from "@/lib/orders";
import { galleryItemSchema } from "@/lib/validations";

export interface GalleryActionResult {
  ok: boolean;
  error?: string;
}

function invalidateGallery() {
  updateTag(GALLERY_CACHE_TAG);
  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/admin/gallery");
}

export async function createGalleryItemAction(
  formData: FormData
): Promise<GalleryActionResult> {
  if (!(await requireAdminPermission("gallery"))) {
    return { ok: false, error: "Permission denied or session expired." };
  }

  const parsed = galleryItemSchema.safeParse({
    title: formData.get("title"),
    category: formData.get("category"),
    imageUrl: formData.get("imageUrl"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid gallery photo.",
    };
  }

  await db.insert(galleryItems).values({
    ...parsed.data,
    isActive: true,
  });

  invalidateGallery();
  return { ok: true };
}

export async function toggleGalleryItemAction(
  id: number,
  nextActive: boolean
): Promise<GalleryActionResult> {
  if (!(await requireAdminPermission("gallery"))) {
    return { ok: false, error: "Permission denied or session expired." };
  }

  await db
    .update(galleryItems)
    .set({ isActive: nextActive })
    .where(eq(galleryItems.id, id));

  invalidateGallery();
  return { ok: true };
}

export async function deleteGalleryItemAction(
  id: number
): Promise<GalleryActionResult> {
  if (!(await requireAdminPermission("gallery"))) {
    return { ok: false, error: "Permission denied or session expired." };
  }

  await db.delete(galleryItems).where(eq(galleryItems.id, id));
  invalidateGallery();
  return { ok: true };
}
