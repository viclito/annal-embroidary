import { QuotesManager } from "@/components/admin/quotes-manager";
import { getCurrentAdmin } from "@/lib/auth";
import { getRecentInquiries } from "@/lib/pricing";

export default async function AdminQuotesPage() {
  const currentAdmin = await getCurrentAdmin();
  if (!currentAdmin) return null;

  const can = (perm: (typeof currentAdmin.permissions)[number]) =>
    currentAdmin.isSuperAdmin || currentAdmin.permissions.includes(perm);

  if (!can("inquiries")) {
    return (
      <section className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-6 text-sm text-[#645975]">
        You do not have permission to view Quote Requests.
      </section>
    );
  }

  const inquiries = await getRecentInquiries(50);
  return <QuotesManager inquiries={inquiries} canOrders={can("orders")} />;
}
