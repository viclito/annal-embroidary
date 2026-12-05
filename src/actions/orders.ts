"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { inquiries, orders } from "@/db/schema";
import { requireAdminPermission } from "@/lib/auth";
import {
  lookupOrderForTracking,
} from "@/lib/orders";
import {
  type OrderStageKey,
  type TrackedOrderView,
} from "@/lib/order-utils";
import { orderPaymentSchema, orderSchema } from "@/lib/validations";

export interface OrderActionResult {
  ok: boolean;
  error?: string;
}

export interface TrackOrderState {
  searched?: boolean;
  error?: string;
  order?: TrackedOrderView | null;
}

export async function trackOrderAction(
  _prevState: TrackOrderState,
  formData: FormData
): Promise<TrackOrderState> {
  const orderCode = String(formData.get("orderCode") ?? "").trim();
  const phoneLast4 = String(formData.get("phoneLast4") ?? "").replace(/\D/g, "");

  if (!orderCode) {
    return { searched: true, error: "Please enter your Order ID or Bill No." };
  }
  if (phoneLast4.length !== 4) {
    return {
      searched: true,
      error: "Please enter the last 4 digits of your mobile number.",
    };
  }

  const order = await lookupOrderForTracking(orderCode, phoneLast4);
  if (!order) {
    return {
      searched: true,
      order: null,
      error:
        "No matching order found. Check your Order ID and last 4 phone digits, or message us on WhatsApp.",
    };
  }

  return { searched: true, order };
}

export async function createOrderAction(
  formData: FormData
): Promise<OrderActionResult> {
  if (!(await requireAdminPermission("orders"))) {
    return { ok: false, error: "Permission denied or session expired." };
  }

  const parsed = orderSchema.safeParse({
    orderCode: formData.get("orderCode"),
    customerName: formData.get("customerName"),
    phone: formData.get("phone"),
    workType: formData.get("workType"),
    stage: formData.get("stage") ?? "received",
    totalAmount: formData.get("totalAmount") ?? 0,
    advanceAmount: formData.get("advanceAmount") ?? 0,
    dueDate: formData.get("dueDate") ?? "",
    referenceImageUrl: formData.get("referenceImageUrl") ?? "",
    designNotes: formData.get("designNotes") ?? "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid order details.",
    };
  }

  const existing = await db
    .select({ id: orders.id })
    .from(orders)
    .where(eq(orders.orderCode, parsed.data.orderCode))
    .limit(1);

  if (existing.length > 0) {
    return {
      ok: false,
      error: `Order ID "${parsed.data.orderCode}" already exists. Use another ID or bill number.`,
    };
  }

  const inquiryIdRaw = formData.get("inquiryId");
  const inquiryId = inquiryIdRaw ? Number(inquiryIdRaw) : null;

  await db.insert(orders).values(parsed.data);

  if (inquiryId && Number.isInteger(inquiryId)) {
    await db
      .update(inquiries)
      .set({ status: "converted" })
      .where(eq(inquiries.id, inquiryId));
  }

  revalidatePath("/admin");
  return { ok: true };
}

export async function updateOrderStageAction(
  id: number,
  stage: OrderStageKey
): Promise<OrderActionResult> {
  if (!(await requireAdminPermission("orders"))) {
    return { ok: false, error: "Permission denied or session expired." };
  }

  await db
    .update(orders)
    .set({ stage, updatedAt: new Date() })
    .where(eq(orders.id, id));

  revalidatePath("/admin");
  return { ok: true };
}

export async function updateOrderDetailsAction(
  id: number,
  formData: FormData
): Promise<OrderActionResult> {
  if (!(await requireAdminPermission("orders"))) {
    return { ok: false, error: "Permission denied or session expired." };
  }

  const parsed = orderPaymentSchema.safeParse({
    totalAmount: formData.get("totalAmount") ?? 0,
    advanceAmount: formData.get("advanceAmount") ?? 0,
    dueDate: formData.get("dueDate") ?? "",
    designNotes: formData.get("designNotes") ?? "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid payment details.",
    };
  }

  await db
    .update(orders)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(orders.id, id));

  revalidatePath("/admin");
  return { ok: true };
}

export async function deleteOrderAction(id: number): Promise<OrderActionResult> {
  if (!(await requireAdminPermission("orders"))) {
    return { ok: false, error: "Permission denied or session expired." };
  }

  await db.delete(orders).where(eq(orders.id, id));
  revalidatePath("/admin");
  return { ok: true };
}

export async function settleAndDeliverOrderAction(
  id: number
): Promise<OrderActionResult> {
  if (!(await requireAdminPermission("orders"))) {
    return { ok: false, error: "Permission denied or session expired." };
  }

  const rows = await db
    .select()
    .from(orders)
    .where(eq(orders.id, id))
    .limit(1);
  const existing = rows[0];
  if (!existing) {
    return { ok: false, error: "Order not found." };
  }

  await db
    .update(orders)
    .set({
      advanceAmount: existing.totalAmount,
      stage: "picked_up",
      updatedAt: new Date(),
    })
    .where(eq(orders.id, id));

  revalidatePath("/admin");
  return { ok: true };
}
