import { OrdersTable } from "@/components/admin/orders-table";
import { getCurrentAdmin } from "@/lib/auth";
import { getCurrentDebtSlot } from "@/lib/debt-reminders";
import { getTodayIstIso } from "@/lib/order-utils";
import { getOrdersForAdmin } from "@/lib/orders";
import { getAllPricingItemsForAdmin } from "@/lib/pricing";

export default async function AdminOrdersPage() {
  const currentAdmin = await getCurrentAdmin();
  if (!currentAdmin) return null;

  const allowed =
    currentAdmin.isSuperAdmin || currentAdmin.permissions.includes("orders");
  if (!allowed) {
    return (
      <section className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-6 text-sm text-[#645975]">
        You do not have permission to view Orders.
      </section>
    );
  }

  const [orders, pricingItems] = await Promise.all([
    getOrdersForAdmin(),
    getAllPricingItemsForAdmin(),
  ]);

  const workOptions = pricingItems.map(
    (item) => `${item.category} — ${item.workName}`
  );

  return (
    <OrdersTable
      orders={orders}
      workOptions={workOptions}
      todayIst={getTodayIstIso()}
      currentSlot={getCurrentDebtSlot()}
    />
  );
}
