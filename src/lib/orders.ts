import { and, count, desc, eq, gt, ilike, ne } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import {
  adminUsers,
  customers,
  designs,
  galleryItems,
  inquiries,
  notificationLogs,
  orders,
  pricingItems,
  reviews,
  type DesignItem,
  type GalleryItem,
  type NotificationLog,
  type Order,
  type Review,
} from "@/db/schema";
import { getCustomerOrderHistory } from "@/lib/customers";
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

export interface AdminSidebarCounts {
  ordersTotal: number;
  activeOrdersCount: number;
  debtOrdersCount: number;
  customersCount: number;
  inquiriesCount: number;
  galleryCount: number;
  designsCount: number;
  reviewsCount: number;
  pendingAdminsCount: number;
  pricesTotal: number;
  categoryCounts: Array<[string, number]>;
}

export async function getAdminSidebarCounts(
  includePendingAdmins: boolean
): Promise<AdminSidebarCounts> {
  const [
    [ordersAgg],
    [activeAgg],
    [debtAgg],
    [customersAgg],
    [inquiriesAgg],
    [galleryAgg],
    [designsAgg],
    [reviewsAgg],
    pendingAggRows,
    priceCategories,
  ] = await Promise.all([
    db.select({ n: count() }).from(orders),
    db
      .select({ n: count() })
      .from(orders)
      .where(ne(orders.stage, "picked_up")),
    db
      .select({ n: count() })
      .from(orders)
      .where(
        and(
          eq(orders.stage, "picked_up"),
          gt(orders.totalAmount, orders.advanceAmount)
        )
      ),
    db.select({ n: count() }).from(customers),
    db.select({ n: count() }).from(inquiries),
    db.select({ n: count() }).from(galleryItems),
    db.select({ n: count() }).from(designs),
    db.select({ n: count() }).from(reviews),
    includePendingAdmins
      ? db
          .select({ n: count() })
          .from(adminUsers)
          .where(eq(adminUsers.status, "pending"))
      : Promise.resolve([{ n: 0 }]),
    db.select({ category: pricingItems.category }).from(pricingItems),
  ]);

  const catMap = new Map<string, number>();
  for (const row of priceCategories) {
    catMap.set(row.category, (catMap.get(row.category) ?? 0) + 1);
  }

  return {
    ordersTotal: Number(ordersAgg?.n ?? 0),
    activeOrdersCount: Number(activeAgg?.n ?? 0),
    debtOrdersCount: Number(debtAgg?.n ?? 0),
    customersCount: Number(customersAgg?.n ?? 0),
    inquiriesCount: Number(inquiriesAgg?.n ?? 0),
    galleryCount: Number(galleryAgg?.n ?? 0),
    designsCount: Number(designsAgg?.n ?? 0),
    reviewsCount: Number(reviewsAgg?.n ?? 0),
    pendingAdminsCount: Number(pendingAggRows[0]?.n ?? 0),
    pricesTotal: priceCategories.length,
    categoryCounts: Array.from(catMap.entries()),
  };
}

export async function getOrderDetailForAdmin(id: number): Promise<{
  order: Order;
  customerHistory: Order[];
  logs: NotificationLog[];
} | null> {
  const order = await getOrderByIdForAdmin(id);
  if (!order) return null;

  const [{ orders: customerHistory }, logs] = await Promise.all([
    getCustomerOrderHistory({
      customerId: order.customerId,
      phone: order.phone,
    }),
    db
      .select()
      .from(notificationLogs)
      .where(eq(notificationLogs.orderId, order.id))
      .orderBy(desc(notificationLogs.createdAt))
      .limit(20),
  ]);

  return { order, customerHistory, logs };
}

export async function getRecentNotificationLogs(
  limitCount = 25
): Promise<NotificationLog[]> {
  return db
    .select()
    .from(notificationLogs)
    .orderBy(desc(notificationLogs.createdAt))
    .limit(limitCount);
}
