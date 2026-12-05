import { desc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { customers, orders, type Customer, type Order } from "@/db/schema";
import { getPaymentSummary } from "@/lib/order-utils";

export function normalizePhone10(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length >= 10) return digits.slice(-10);
  return digits;
}

export interface CustomerSummary extends Customer {
  orderCount: number;
  pickedUpCount: number;
  totalBilled: number;
  totalPaid: number;
  outstandingDebt: number;
  lastOrderDate: string;
}

export async function upsertCustomerFromOrder(input: {
  name: string;
  phone: string;
  email?: string;
}): Promise<Customer> {
  const phoneNormalized = normalizePhone10(input.phone);
  const cleanName = input.name.trim();
  const cleanPhone = input.phone.trim();
  const cleanEmail = (input.email ?? "").trim().toLowerCase();

  if (!phoneNormalized) {
    const [created] = await db
      .insert(customers)
      .values({
        name: cleanName,
        phone: cleanPhone,
        phoneNormalized: cleanPhone,
        email: cleanEmail,
      })
      .returning();
    return created;
  }

  const existing = await db
    .select()
    .from(customers)
    .where(eq(customers.phoneNormalized, phoneNormalized))
    .limit(1);

  if (existing[0]) {
    const prev = existing[0];
    const [updated] = await db
      .update(customers)
      .set({
        name: cleanName || prev.name,
        phone: cleanPhone || prev.phone,
        email: cleanEmail || prev.email,
        updatedAt: new Date(),
      })
      .where(eq(customers.id, prev.id))
      .returning();
    return updated;
  }

  const [created] = await db
    .insert(customers)
    .values({
      name: cleanName,
      phone: cleanPhone,
      phoneNormalized,
      email: cleanEmail,
    })
    .returning();
  return created;
}

export async function backfillCustomersForExistingOrders(): Promise<number> {
  const unlinked = await db
    .select()
    .from(orders)
    .where(isNull(orders.customerId));

  if (unlinked.length === 0) return 0;

  let linked = 0;
  for (const ord of unlinked) {
    const customer = await upsertCustomerFromOrder({
      name: ord.customerName,
      phone: ord.phone,
      email: ord.customerEmail,
    });
    await db
      .update(orders)
      .set({ customerId: customer.id })
      .where(eq(orders.id, ord.id));
    linked += 1;
  }
  return linked;
}

export async function getCustomersWithStats(): Promise<CustomerSummary[]> {
  await backfillCustomersForExistingOrders();

  const [allCustomers, allOrders] = await Promise.all([
    db.select().from(customers).orderBy(desc(customers.updatedAt), desc(customers.id)),
    db.select().from(orders).orderBy(desc(orders.createdAt), desc(orders.id)),
  ]);

  const statsMap = new Map<
    number,
    {
      orderCount: number;
      pickedUpCount: number;
      totalBilled: number;
      totalPaid: number;
      outstandingDebt: number;
      lastOrderDate: string;
    }
  >();

  for (const ord of allOrders) {
    if (!ord.customerId) continue;
    const pay = getPaymentSummary(ord.totalAmount, ord.advanceAmount);
    const prev = statsMap.get(ord.customerId) ?? {
      orderCount: 0,
      pickedUpCount: 0,
      totalBilled: 0,
      totalPaid: 0,
      outstandingDebt: 0,
      lastOrderDate: ord.createdAt.toISOString(),
    };
    prev.orderCount += 1;
    if (ord.stage === "picked_up") {
      prev.pickedUpCount += 1;
      prev.outstandingDebt += pay.balance;
    }
    prev.totalBilled += pay.total;
    prev.totalPaid += pay.advance;
    if (ord.createdAt.toISOString() > prev.lastOrderDate) {
      prev.lastOrderDate = ord.createdAt.toISOString();
    }
    statsMap.set(ord.customerId, prev);
  }

  return allCustomers.map((c) => {
    const s = statsMap.get(c.id) ?? {
      orderCount: 0,
      pickedUpCount: 0,
      totalBilled: 0,
      totalPaid: 0,
      outstandingDebt: 0,
      lastOrderDate: c.createdAt.toISOString(),
    };
    return { ...c, ...s };
  });
}

export async function getCustomerOrderHistory(input: {
  customerId?: number | null;
  phone?: string;
}): Promise<{ customer: Customer | null; orders: Order[] }> {
  let customer: Customer | null = null;
  if (input.customerId) {
    const rows = await db
      .select()
      .from(customers)
      .where(eq(customers.id, input.customerId))
      .limit(1);
    customer = rows[0] ?? null;
  }

  if (!customer && input.phone) {
    const norm = normalizePhone10(input.phone);
    if (norm) {
      const rows = await db
        .select()
        .from(customers)
        .where(eq(customers.phoneNormalized, norm))
        .limit(1);
      customer = rows[0] ?? null;
    }
  }

  if (customer) {
    const history = await db
      .select()
      .from(orders)
      .where(eq(orders.customerId, customer.id))
      .orderBy(desc(orders.createdAt), desc(orders.id));
    return { customer, orders: history };
  }

  if (input.phone) {
    const norm = normalizePhone10(input.phone);
    const all = await db
      .select()
      .from(orders)
      .orderBy(desc(orders.createdAt), desc(orders.id));
    return {
      customer: null,
      orders: all.filter((o) => normalizePhone10(o.phone) === norm),
    };
  }

  return { customer: null, orders: [] };
}
