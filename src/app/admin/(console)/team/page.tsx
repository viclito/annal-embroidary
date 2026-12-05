import { TeamManager } from "@/components/admin/team-manager";
import { getAllAdminUsersForSuperAdmin } from "@/lib/admin-users";
import { getCurrentAdmin } from "@/lib/auth";

export default async function AdminTeamPage() {
  const currentAdmin = await getCurrentAdmin();
  if (!currentAdmin) return null;

  if (!currentAdmin.isSuperAdmin) {
    return (
      <section className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-6 text-sm text-[#645975]">
        Only the Super Admin can manage Team &amp; Access.
      </section>
    );
  }

  const users = await getAllAdminUsersForSuperAdmin();
  return <TeamManager users={users} />;
}
