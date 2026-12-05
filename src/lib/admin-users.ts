import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { adminUsers, type AdminUser } from "@/db/schema";

export async function getAllAdminUsersForSuperAdmin(): Promise<AdminUser[]> {
  const rows = await db
    .select()
    .from(adminUsers)
    .orderBy(desc(adminUsers.requestedAt));

  const rank: Record<string, number> = {
    pending: 0,
    approved: 1,
    declined: 2,
  };

  return rows.sort((a, b) => {
    if (a.isSuperAdmin !== b.isSuperAdmin) return a.isSuperAdmin ? -1 : 1;
    const ra = rank[a.status] ?? 9;
    const rb = rank[b.status] ?? 9;
    if (ra !== rb) return ra - rb;
    return (
      new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime()
    );
  });
}

export async function getPendingAdminRequestsCount(): Promise<number> {
  const rows = await db
    .select({ id: adminUsers.id })
    .from(adminUsers)
    .where(eq(adminUsers.status, "pending"));
  return rows.length;
}
