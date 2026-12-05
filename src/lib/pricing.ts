import { asc, desc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { inquiries, pricingItems, type Inquiry, type PricingItem } from "@/db/schema";
import { ensureStarterPricing } from "@/db/seed";

export const PRICING_CACHE_TAG = "pricing";

export async function getPublicPricingItems(): Promise<PricingItem[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(PRICING_CACHE_TAG);

  await ensureStarterPricing();

  return db
    .select()
    .from(pricingItems)
    .where(eq(pricingItems.isActive, true))
    .orderBy(asc(pricingItems.sortOrder), asc(pricingItems.id));
}

export async function getAllPricingItemsForAdmin(): Promise<PricingItem[]> {
  await ensureStarterPricing();

  return db
    .select()
    .from(pricingItems)
    .orderBy(asc(pricingItems.sortOrder), asc(pricingItems.id));
}

export async function getRecentInquiries(limit = 20): Promise<Inquiry[]> {
  return db
    .select()
    .from(inquiries)
    .orderBy(desc(inquiries.createdAt))
    .limit(limit);
}
