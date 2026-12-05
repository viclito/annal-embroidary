import Link from "next/link";
import { DashboardOverview } from "@/components/admin/dashboard-overview";
import { getCurrentAdmin } from "@/lib/auth";
import { getTodayIstIso } from "@/lib/order-utils";
import { getOrdersForAdmin } from "@/lib/orders";
import { getAllPricingItemsForAdmin } from "@/lib/pricing";

export default async function AdminDashboardPage() {
  const currentAdmin = await getCurrentAdmin();
  if (!currentAdmin) return null;

  const can = (perm: (typeof currentAdmin.permissions)[number]) =>
    currentAdmin.isSuperAdmin || currentAdmin.permissions.includes(perm);

  if (!can("overview")) {
    const firstAllowed = can("orders")
      ? { href: "/admin/orders", label: "Open Orders" }
      : can("prices")
        ? { href: "/admin/prices", label: "Open Starting Prices" }
        : can("inquiries")
          ? { href: "/admin/quotes", label: "Open Quote Requests" }
          : null;

    return (
      <section className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-6">
        <h1 className="text-lg font-semibold text-[#191421]">
          Welcome, {currentAdmin.name}
        </h1>
        <p className="mt-1 text-sm text-[#645975]">
          Your role ({currentAdmin.roleLabel}) has access to the sections shown
          in the left navigation.
        </p>
        {firstAllowed ? (
          <Link
            href={firstAllowed.href}
            className="mt-4 inline-flex rounded-xl bg-[#583E74] px-4 py-2 text-xs font-semibold text-white hover:bg-[#462F5E]"
          >
            {firstAllowed.label}
          </Link>
        ) : null}
      </section>
    );
  }

  const [orders, items] = await Promise.all([
    can("orders") || can("overview")
      ? getOrdersForAdmin()
      : Promise.resolve([]),
    can("prices") || can("overview")
      ? getAllPricingItemsForAdmin()
      : Promise.resolve([]),
  ]);

  return (
    <DashboardOverview
      orders={orders}
      items={items}
      todayIso={getTodayIstIso()}
      canOrders={can("orders")}
      canPrices={can("prices")}
    />
  );
}
