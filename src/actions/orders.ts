"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { inquiries, notificationLogs, orders } from "@/db/schema";
import { requireAdminPermission } from "@/lib/auth";
import { upsertCustomerFromOrder } from "@/lib/customers";
import {
  appendSlotForToday,
  getCurrentDebtSlot,
  getSlotDisplayLabel,
  runScheduledDebtReminders,
} from "@/lib/debt-reminders";
import {
  sendDebtReminderEmailsForOrder,
  sendOrderCompletedEmail,
  sendOrderCreatedEmail,
} from "@/lib/mailer";
import { lookupOrderForTracking } from "@/lib/orders";
import {
  getTodayIstIso,
  type OrderStageKey,
  type TrackedOrderView,
} from "@/lib/order-utils";
import {
  orderFullUpdateSchema,
  orderPaymentSchema,
  orderSchema,
} from "@/lib/validations";

export interface OrderActionResult {
  ok: boolean;
  error?: string;
}

export interface TrackOrderState {
  searched?: boolean;
  error?: string;
  order?: TrackedOrderView | null;
}

function revalidateOrderPaths(orderId?: number) {
  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  revalidatePath("/admin/customers");
  revalidatePath("/admin/quotes");
  revalidatePath("/admin/shop");
  if (orderId) {
    revalidatePath(`/admin/orders/${orderId}`);
  }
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
    customerEmail: formData.get("customerEmail") ?? "",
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

  const customer = await upsertCustomerFromOrder({
    name: parsed.data.customerName,
    phone: parsed.data.phone,
    email: parsed.data.customerEmail,
  });

  const inquiryIdRaw = formData.get("inquiryId");
  const inquiryId = inquiryIdRaw ? Number(inquiryIdRaw) : null;

  const [created] = await db
    .insert(orders)
    .values({
      ...parsed.data,
      customerId: customer.id,
      customerEmail: parsed.data.customerEmail || customer.email,
      deliveredAt: parsed.data.stage === "picked_up" ? new Date() : null,
    })
    .returning();

  if (inquiryId && Number.isInteger(inquiryId)) {
    await db
      .update(inquiries)
      .set({ status: "converted" })
      .where(eq(inquiries.id, inquiryId));
  }

  await sendOrderCreatedEmail(created).catch(() => {});

  revalidateOrderPaths(created.id);
  return { ok: true };
}

export async function updateOrderStageAction(
  id: number,
  stage: OrderStageKey
): Promise<OrderActionResult> {
  if (!(await requireAdminPermission("orders"))) {
    return { ok: false, error: "Permission denied or session expired." };
  }

  const existingRows = await db
    .select()
    .from(orders)
    .where(eq(orders.id, id))
    .limit(1);
  const existing = existingRows[0];
  if (!existing) {
    return { ok: false, error: "Order not found." };
  }

  const [updated] = await db
    .update(orders)
    .set({
      stage,
      deliveredAt:
        stage === "picked_up"
          ? existing.deliveredAt ?? new Date()
          : existing.deliveredAt,
      updatedAt: new Date(),
    })
    .where(eq(orders.id, id))
    .returning();

  if (
    updated &&
    existing.stage !== stage &&
    (stage === "ready_for_pickup" || stage === "picked_up")
  ) {
    await sendOrderCompletedEmail(updated).catch(() => {});
  }

  revalidateOrderPaths(id);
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

  revalidateOrderPaths(id);
  return { ok: true };
}

export async function updateOrderFullAction(
  id: number,
  formData: FormData
): Promise<OrderActionResult> {
  if (!(await requireAdminPermission("orders"))) {
    return { ok: false, error: "Permission denied or session expired." };
  }

  const existingRows = await db
    .select()
    .from(orders)
    .where(eq(orders.id, id))
    .limit(1);
  const existing = existingRows[0];
  if (!existing) {
    return { ok: false, error: "Order not found." };
  }

  const parsed = orderFullUpdateSchema.safeParse({
    customerName: formData.get("customerName"),
    phone: formData.get("phone"),
    customerEmail: formData.get("customerEmail") ?? "",
    workType: formData.get("workType"),
    stage: formData.get("stage") ?? existing.stage,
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

  const customer = await upsertCustomerFromOrder({
    name: parsed.data.customerName,
    phone: parsed.data.phone,
    email: parsed.data.customerEmail,
  });

  const [updated] = await db
    .update(orders)
    .set({
      ...parsed.data,
      customerId: customer.id,
      customerEmail: parsed.data.customerEmail || customer.email,
      deliveredAt:
        parsed.data.stage === "picked_up"
          ? existing.deliveredAt ?? new Date()
          : existing.deliveredAt,
      updatedAt: new Date(),
    })
    .where(eq(orders.id, id))
    .returning();

  if (
    updated &&
    existing.stage !== parsed.data.stage &&
    (parsed.data.stage === "ready_for_pickup" ||
      parsed.data.stage === "picked_up")
  ) {
    await sendOrderCompletedEmail(updated).catch(() => {});
  }

  revalidateOrderPaths(id);
  return { ok: true };
}

export async function deleteOrderAction(id: number): Promise<OrderActionResult> {
  if (!(await requireAdminPermission("orders"))) {
    return { ok: false, error: "Permission denied or session expired." };
  }

  await db.delete(orders).where(eq(orders.id, id));
  revalidateOrderPaths(id);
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

  const [updated] = await db
    .update(orders)
    .set({
      advanceAmount: existing.totalAmount,
      stage: "picked_up",
      deliveredAt: existing.deliveredAt ?? new Date(),
      updatedAt: new Date(),
    })
    .where(eq(orders.id, id))
    .returning();

  if (updated) {
    await sendOrderCompletedEmail(updated).catch(() => {});
  }

  revalidateOrderPaths(id);
  return { ok: true };
}

export async function deliverWithDebtAction(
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

  const [updated] = await db
    .update(orders)
    .set({
      stage: "picked_up",
      deliveredAt: existing.deliveredAt ?? new Date(),
      updatedAt: new Date(),
    })
    .where(eq(orders.id, id))
    .returning();

  if (updated) {
    await sendOrderCompletedEmail(updated).catch(() => {});
  }

  revalidateOrderPaths(id);
  return { ok: true };
}

export async function markDebtWhatsappSentAction(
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

  const todayIst = getTodayIstIso();
  const slot = getCurrentDebtSlot();
  const next = appendSlotForToday(
    existing.debtWhatsappDateIst,
    existing.debtWhatsappSlots,
    todayIst,
    slot
  );

  await db
    .update(orders)
    .set({
      lastDebtWhatsappAt: new Date(),
      debtWhatsappDateIst: next.dateIst,
      debtWhatsappSlots: next.slots,
    })
    .where(eq(orders.id, id));

  await db.insert(notificationLogs).values({
    orderId: existing.id,
    orderCode: existing.orderCode,
    channel: "whatsapp",
    eventType: "debt_reminder",
    recipient: existing.phone,
    subject: `${getSlotDisplayLabel(slot)} WhatsApp debt reminder`,
    status: "sent",
  });

  revalidateOrderPaths(id);
  return { ok: true };
}

export async function sendOrderDebtEmailNowAction(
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

  const slotLabel = getSlotDisplayLabel(getCurrentDebtSlot());
  const res = await sendDebtReminderEmailsForOrder(existing, slotLabel);
  revalidateOrderPaths(id);
  return res;
}

export async function runDebtEmailRemindersNowAction(): Promise<{
  ok: boolean;
  error?: string;
  sentCount?: number;
  skippedCount?: number;
  failedCount?: number;
  slot?: string;
}> {
  if (!(await requireAdminPermission("orders"))) {
    return { ok: false, error: "Permission denied or session expired." };
  }

  const summary = await runScheduledDebtReminders();
  revalidateOrderPaths();
  return { ok: true, ...summary };
}
