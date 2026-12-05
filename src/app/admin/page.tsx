import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminLogin } from "@/components/admin/admin-login";
import { PriceManager } from "@/components/admin/price-manager";
import { getAllAdminUsersForSuperAdmin } from "@/lib/admin-users";
import { getAuthNotice, getCurrentAdmin } from "@/lib/auth";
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
  const currentAdmin = await getCurrentAdmin();
  if (!currentAdmin) {
    const notice = await getAuthNotice();
    return <AdminLogin notice={notice} />;
  }

  const can = (perm: (typeof currentAdmin.permissions)[number]) =>
    currentAdmin.isSuperAdmin || currentAdmin.permissions.includes(perm);

  const [
    items,
    inquiries,
    orders,
    nextOrderCode,
    galleryItems,
    reviews,
    designs,
    adminUsersList,
  ] = await Promise.all([
    can("prices") || can("orders") || can("overview")
      ? getAllPricingItemsForAdmin()
      : Promise.resolve([]),
    can("inquiries") || can("overview")
      ? getRecentInquiries(30)
      : Promise.resolve([]),
    can("orders") || can("overview")
      ? getOrdersForAdmin()
      : Promise.resolve([]),
    can("orders") ? getNextAutoOrderCode() : Promise.resolve("AE-1001"),
    can("gallery") ? getAllGalleryItemsForAdmin() : Promise.resolve([]),
    can("reviews") ? getAllReviewsForAdmin() : Promise.resolve([]),
    can("designs") || can("orders")
      ? getAllDesignsForAdmin()
      : Promise.resolve([]),
    currentAdmin.isSuperAdmin
      ? getAllAdminUsersForSuperAdmin()
      : Promise.resolve([]),
  ]);

  return (
    <PriceManager
      currentAdmin={currentAdmin}
      adminUsers={adminUsersList}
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
