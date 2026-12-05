import { PricesListEditor } from "@/components/admin/prices-list-editor";
import { getCurrentAdmin } from "@/lib/auth";
import { getAllPricingItemsForAdmin } from "@/lib/pricing";

export default async function AdminPricesPage() {
  const currentAdmin = await getCurrentAdmin();
  if (!currentAdmin) return null;

  const allowed =
    currentAdmin.isSuperAdmin || currentAdmin.permissions.includes("prices");
  if (!allowed) {
    return (
      <section className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-6 text-sm text-[#645975]">
        You do not have permission to manage Starting Prices.
      </section>
    );
  }

  const items = await getAllPricingItemsForAdmin();
  return <PricesListEditor items={items} />;
}
