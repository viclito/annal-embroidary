import { desc, eq, ilike } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import {
  designs,
  galleryItems,
  orders,
  reviews,
  type DesignItem,
  type GalleryItem,
  type Order,
  type Review,
} from "@/db/schema";
import {
  getPaymentSummary,
  type TrackedOrderView,
} from "@/lib/order-utils";

export const GALLERY_CACHE_TAG = "gallery";
export const REVIEWS_CACHE_TAG = "reviews";
export const DESIGNS_CACHE_TAG = "designs";

export async function lookupOrderForTracking(
  orderCodeInput: string,
  phoneLast4Input: string
): Promise<TrackedOrderView | null> {
  const code = orderCodeInput.trim().toUpperCase();
  const last4 = phoneLast4Input.replace(/\D/g, "").slice(-4);
  if (!code || last4.length !== 4) return null;

  const matches = await db
    .select()
    .from(orders)
    .where(ilike(orders.orderCode, code))
    .limit(1);

  const match = matches[0];
  if (!match) return null;

  const storedLast4 = match.phone.replace(/\D/g, "").slice(-4);
  if (storedLast4 !== last4) return null;

  return {
    orderCode: match.orderCode,
    customerName: match.customerName,
    workType: match.workType,
    stage: match.stage,
    dueDate: match.dueDate,
    referenceImageUrl: match.referenceImageUrl,
    payment: getPaymentSummary(match.totalAmount, match.advanceAmount),
    updatedAt: match.updatedAt.toISOString(),
  };
}

export async function getOrdersForAdmin(): Promise<Order[]> {
  return db
    .select()
    .from(orders)
    .orderBy(desc(orders.updatedAt), desc(orders.id));
}

export async function getNextAutoOrderCode(): Promise<string> {
  const all = await db
    .select({ orderCode: orders.orderCode })
    .from(orders)
    .orderBy(desc(orders.id));

  let maxNum = 1000;
  for (const row of all) {
    const m = /^ANN-(\d+)$/i.exec(row.orderCode.trim());
    if (m) {
      const parsed = Number(m[1]);
      if (Number.isFinite(parsed) && parsed > maxNum) {
        maxNum = parsed;
      }
    }
  }
  return `ANN-${maxNum + 1}`;
}

export async function getPublicGalleryItems(): Promise<GalleryItem[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(GALLERY_CACHE_TAG);

  return db
    .select()
    .from(galleryItems)
    .where(eq(galleryItems.isActive, true))
    .orderBy(desc(galleryItems.createdAt));
}

export async function getAllGalleryItemsForAdmin(): Promise<GalleryItem[]> {
  return db
    .select()
    .from(galleryItems)
    .orderBy(desc(galleryItems.createdAt));
}

export async function getOrderByIdForAdmin(id: number): Promise<Order | null> {
  if (!Number.isInteger(id) || id <= 0) return null;
  const rows = await db
    .select()
    .from(orders)
    .where(eq(orders.id, id))
    .limit(1);
  return rows[0] ?? null;
}

export async function getPublicReviews(): Promise<Review[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(REVIEWS_CACHE_TAG);

  return db
    .select()
    .from(reviews)
    .where(eq(reviews.isActive, true))
    .orderBy(desc(reviews.createdAt));
}

export async function getAllReviewsForAdmin(): Promise<Review[]> {
  return db.select().from(reviews).orderBy(desc(reviews.createdAt));
}

export async function getPublicDesigns(): Promise<DesignItem[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(DESIGNS_CACHE_TAG);

  return db
    .select()
    .from(designs)
    .where(eq(designs.isActive, true))
    .orderBy(desc(designs.createdAt));
}

export async function getAllDesignsForAdmin(): Promise<DesignItem[]> {
  return db.select().from(designs).orderBy(desc(designs.createdAt));
}
