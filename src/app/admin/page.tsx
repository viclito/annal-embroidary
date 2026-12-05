import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminLogin } from "@/components/admin/admin-login";
import { PriceManager } from "@/components/admin/price-manager";
import { isAdminAuthenticated } from "@/lib/auth";
import { getTodayIstIso } from "@/lib/order-utils";
import {
  getAllDesignsForAdmin,
  getAllGalleryItemsForAdmin,
  getAllReviewsForAdmin,
  getNextAutoOrderCode,
  getOrdersForAdmin,
} from "@/lib/orders";
import { getAllPricingItemsForAdmin, getRecentInquiries } from "@/lib/pricing";

export const metadata: Metadata = {
  title: "Shop Admin — Annal Embroidery",
  robots: { index: false, follow: false },
};

async function AdminGate() {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return <AdminLogin />;
  }

  const [
    items,
    inquiries,
    orders,
    nextOrderCode,
    galleryItems,
    reviews,
    designs,
  ] = await Promise.all([
    getAllPricingItemsForAdmin(),
    getRecentInquiries(30),
    getOrdersForAdmin(),
    getNextAutoOrderCode(),
    getAllGalleryItemsForAdmin(),
    getAllReviewsForAdmin(),
    getAllDesignsForAdmin(),
  ]);

  return (
    <PriceManager
      items={items}
      inquiries={inquiries}
      orders={orders}
      nextOrderCode={nextOrderCode}
      galleryItems={galleryItems}
      reviews={reviews}
      designs={designs}
      todayIso={getTodayIstIso()}
    />
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--surface)] text-sm text-[var(--muted)]">
          Loading shop console...
        </div>
      }
    >
      <AdminGate />
    </Suspense>
  );
}
