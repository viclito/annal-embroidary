import { CustomersManager } from "@/components/admin/customers-manager";
import { getCurrentAdmin } from "@/lib/auth";
import { getCustomersWithStats } from "@/lib/customers";
import { getOrdersForAdmin } from "@/lib/orders";

export default async function AdminCustomersPage() {
  const currentAdmin = await getCurrentAdmin();
  if (!currentAdmin) return null;

  const allowed =
    currentAdmin.isSuperAdmin || currentAdmin.permissions.includes("orders");
  if (!allowed) {
    return (
      <section className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-6 text-sm text-[#645975]">
        You do not have permission to view Customers.
      </section>
    );
  }

  const [customers, orders] = await Promise.all([
    getCustomersWithStats(),
    getOrdersForAdmin(),
  ]);

  return <CustomersManager customers={customers} orders={orders} />;
}
