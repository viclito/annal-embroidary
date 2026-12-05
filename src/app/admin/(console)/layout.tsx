import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { AdminLogin } from "@/components/admin/admin-login";
import { AdminShell } from "@/components/admin/admin-shell";
import { getAuthNotice, getCurrentAdmin } from "@/lib/auth";
import { getCustomersWithStats } from "@/lib/customers";
import {
  getAdminSidebarCounts,
  getAllDesignsForAdmin,
  getNextAutoOrderCode,
} from "@/lib/orders";
import { getAllPricingItemsForAdmin, getRecentInquiries } from "@/lib/pricing";

export const metadata: Metadata = {
  title: "Shop Admin — Annal Embroidery",
  robots: { index: false, follow: false },
};

async function AdminConsoleGate({ children }: { children: ReactNode }) {
  const currentAdmin = await getCurrentAdmin();
  if (!currentAdmin) {
    const notice = await getAuthNotice();
    return <AdminLogin notice={notice} />;
  }

  const can = (perm: (typeof currentAdmin.permissions)[number]) =>
    currentAdmin.isSuperAdmin || currentAdmin.permissions.includes(perm);

  const [
    counts,
    recentInquiries,
    nextOrderCode,
    pricingItems,
    designs,
    customers,
  ] = await Promise.all([
    getAdminSidebarCounts(currentAdmin.isSuperAdmin),
    can("inquiries") ? getRecentInquiries(5) : Promise.resolve([]),
    can("orders") ? getNextAutoOrderCode() : Promise.resolve("ANN-1001"),
    can("orders") || can("prices")
      ? getAllPricingItemsForAdmin()
      : Promise.resolve([]),
    can("orders") ? getAllDesignsForAdmin() : Promise.resolve([]),
    can("orders") ? getCustomersWithStats() : Promise.resolve([]),
  ]);

  const workOptions = pricingItems.map(
    (item) => `${item.category} — ${item.workName}`
  );

  return (
    <AdminShell
      currentAdmin={currentAdmin}
      counts={counts}
      recentInquiries={recentInquiries}
      nextOrderCode={nextOrderCode}
      workOptions={workOptions}
      designs={designs}
      customers={customers}
    >
      {children}
    </AdminShell>
  );
}

export default function AdminConsoleLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F4F1F8] text-sm text-[#645975]">
          Loading shop console...
        </div>
      }
    >
      <AdminConsoleGate>{children}</AdminConsoleGate>
    </Suspense>
  );
}
