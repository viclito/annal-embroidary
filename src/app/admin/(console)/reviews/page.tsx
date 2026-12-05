import { ReviewsManager } from "@/components/admin/reviews-manager";
import { getCurrentAdmin } from "@/lib/auth";
import { getAllReviewsForAdmin } from "@/lib/orders";

export default async function AdminReviewsPage() {
  const currentAdmin = await getCurrentAdmin();
  if (!currentAdmin) return null;

  const allowed =
    currentAdmin.isSuperAdmin || currentAdmin.permissions.includes("reviews");
  if (!allowed) {
    return (
      <section className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-6 text-sm text-[#645975]">
        You do not have permission to manage Reviews.
      </section>
    );
  }

  const items = await getAllReviewsForAdmin();
  return <ReviewsManager items={items} />;
}
