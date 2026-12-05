"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { customers, orders } from "@/db/schema";
import { requireAdminPermission } from "@/lib/auth";
import { normalizePhone10 } from "@/lib/customers";
import { customerUpdateSchema } from "@/lib/validations";

export interface CustomerActionResult {
  ok: boolean;
  error?: string;
}

export async function updateCustomerAction(
  customerId: number,
  formData: FormData
): Promise<CustomerActionResult> {
  if (!(await requireAdminPermission("orders"))) {
    return { ok: false, error: "Permission denied or session expired." };
  }

  const parsed = customerUpdateSchema.safeParse({
    name: formData.get("name"),
    phone: formData.get("phone"),
    email: formData.get("email") ?? "",
    notes: formData.get("notes") ?? "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid customer details.",
    };
  }

  const phoneNormalized = normalizePhone10(parsed.data.phone);
  await db
    .update(customers)
    .set({
      name: parsed.data.name,
      phone: parsed.data.phone,
      phoneNormalized: phoneNormalized || parsed.data.phone,
      email: parsed.data.email,
      notes: parsed.data.notes,
      updatedAt: new Date(),
    })
    .where(eq(customers.id, customerId));

  // Sync customer email onto linked orders that don't have a specific override
  if (parsed.data.email) {
    await db
      .update(orders)
      .set({ customerEmail: parsed.data.email })
      .where(eq(orders.customerId, customerId));
  }

  revalidatePath("/admin/customers");
  revalidatePath("/admin/orders");
  return { ok: true };
}
