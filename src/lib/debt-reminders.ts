import { and, desc, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { orders, type Order } from "@/db/schema";
import { sendDebtReminderEmailsForOrder } from "@/lib/mailer";
import { getTodayIstIso } from "@/lib/order-utils";

export type DebtReminderSlot = "morning" | "evening";

export function getCurrentIstHour(): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    hour12: false,
  }).formatToParts(new Date());
  const hourStr = parts.find((p) => p.type === "hour")?.value ?? "10";
  return Number(hourStr) % 24;
}

export function getCurrentDebtSlot(): DebtReminderSlot {
  return getCurrentIstHour() < 15 ? "morning" : "evening";
}

export function getSlotDisplayLabel(slot: DebtReminderSlot): string {
  return slot === "morning" ? "Morning (1st)" : "Evening (2nd)";
}

export function parseSlotList(csv: string): DebtReminderSlot[] {
  return csv
    .split(",")
    .map((s) => s.trim())
    .filter((s): s is DebtReminderSlot => s === "morning" || s === "evening");
}

export function hasSentSlotToday(
  storedDateIst: string,
  storedSlots: string,
  todayIst: string,
  slot: DebtReminderSlot
): boolean {
  if (storedDateIst !== todayIst) return false;
  return parseSlotList(storedSlots).includes(slot);
}

export function appendSlotForToday(
  storedDateIst: string,
  storedSlots: string,
  todayIst: string,
  slot: DebtReminderSlot
): { dateIst: string; slots: string } {
  const existing = storedDateIst === todayIst ? parseSlotList(storedSlots) : [];
  if (!existing.includes(slot)) {
    existing.push(slot);
  }
  return {
    dateIst: todayIst,
    slots: existing.join(","),
  };
}

export async function getDeliveredOrdersWithDebt(): Promise<Order[]> {
  return db
    .select()
    .from(orders)
    .where(
      and(
        eq(orders.stage, "picked_up"),
        gt(orders.totalAmount, orders.advanceAmount)
      )
    )
    .orderBy(desc(orders.deliveredAt), desc(orders.updatedAt));
}

export async function runScheduledDebtReminders(options?: {
  force?: boolean;
}): Promise<{
  todayIst: string;
  slot: DebtReminderSlot;
  totalDebtOrders: number;
  sentCount: number;
  skippedCount: number;
  failedCount: number;
}> {
  const todayIst = getTodayIstIso();
  const slot = getCurrentDebtSlot();
  const slotLabel = getSlotDisplayLabel(slot);
  const debtOrders = await getDeliveredOrdersWithDebt();

  let sentCount = 0;
  let skippedCount = 0;
  let failedCount = 0;

  for (const order of debtOrders) {
    if (
      !options?.force &&
      hasSentSlotToday(
        order.debtEmailDateIst,
        order.debtEmailSlots,
        todayIst,
        slot
      )
    ) {
      skippedCount += 1;
      continue;
    }

    const res = await sendDebtReminderEmailsForOrder(order, slotLabel);
    if (res.ok) {
      const next = appendSlotForToday(
        order.debtEmailDateIst,
        order.debtEmailSlots,
        todayIst,
        slot
      );
      await db
        .update(orders)
        .set({
          debtEmailDateIst: next.dateIst,
          debtEmailSlots: next.slots,
        })
        .where(eq(orders.id, order.id));
      sentCount += 1;
    } else {
      failedCount += 1;
    }
  }

  return {
    todayIst,
    slot,
    totalDebtOrders: debtOrders.length,
    sentCount,
    skippedCount,
    failedCount,
  };
}
