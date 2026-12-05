import { GalleryManager } from "@/components/admin/gallery-manager";
import { getCurrentAdmin } from "@/lib/auth";
import { getAllGalleryItemsForAdmin } from "@/lib/orders";

export default async function AdminGalleryPage() {
  const currentAdmin = await getCurrentAdmin();
  if (!currentAdmin) return null;

  const allowed =
    currentAdmin.isSuperAdmin || currentAdmin.permissions.includes("gallery");
  if (!allowed) {
    return (
      <section className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-6 text-sm text-[#645975]">
        You do not have permission to manage Gallery.
      </section>
    );
  }

  const items = await getAllGalleryItemsForAdmin();
  return <GalleryManager items={items} />;
}
