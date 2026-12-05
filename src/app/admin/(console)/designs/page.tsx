import { DesignsManager } from "@/components/admin/designs-manager";
import { getCurrentAdmin } from "@/lib/auth";
import { getAllDesignsForAdmin } from "@/lib/orders";

export default async function AdminDesignsPage() {
  const currentAdmin = await getCurrentAdmin();
  if (!currentAdmin) return null;

  const allowed =
    currentAdmin.isSuperAdmin || currentAdmin.permissions.includes("designs");
  if (!allowed) {
    return (
      <section className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-6 text-sm text-[#645975]">
        You do not have permission to manage Designs.
      </section>
    );
  }

  const items = await getAllDesignsForAdmin();
  return <DesignsManager items={items} />;
}
