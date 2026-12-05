import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { OrderDetailEditor } from "@/components/admin/order-detail-editor";
import { getCurrentAdmin } from "@/lib/auth";
import { getOrderDetailForAdmin } from "@/lib/orders";
import { getAllPricingItemsForAdmin } from "@/lib/pricing";

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const currentAdmin = await getCurrentAdmin();
  if (!currentAdmin) return null;

  const allowed =
    currentAdmin.isSuperAdmin || currentAdmin.permissions.includes("orders");
  if (!allowed) {
    return (
      <section className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-6 text-sm text-[#645975]">
        You do not have permission to view this order.
      </section>
    );
  }

  const { id } = await params;
  const orderId = Number(id);
  const [detail, pricingItems] = await Promise.all([
    getOrderDetailForAdmin(orderId),
    getAllPricingItemsForAdmin(),
  ]);

  if (!detail) {
    return (
      <section className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-6">
        <p className="text-sm font-semibold text-[#191421]">Order not found.</p>
        <Link
          href="/admin/orders"
          className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#583E74] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Orders
        </Link>
      </section>
    );
  }

  const workOptions = pricingItems.map(
    (item) => `${item.category} — ${item.workName}`
  );

  return (
    <div className="space-y-4">
      <div>
        <Link
          href="/admin/orders"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#b5a4c8]/40 bg-white px-3 py-1.5 text-xs font-medium text-[#583E74] hover:border-[#583E74]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Orders Table
        </Link>
      </div>

      <OrderDetailEditor
        order={detail.order}
        customerHistory={detail.customerHistory}
        workOptions={workOptions}
        logs={detail.logs}
      />
    </div>
  );
}
