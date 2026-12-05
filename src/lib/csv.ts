import type { Order } from "@/db/schema";
import { getPaymentSummary, getStageMeta } from "@/lib/order-utils";

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildOrdersCsv(orders: Order[]): string {
  const headers = [
    "Order ID",
    "Logged Date",
    "Customer Name",
    "Phone",
    "Work Type",
    "Stage",
    "Total INR",
    "Advance INR",
    "Advance %",
    "Balance INR",
    "Due Date",
    "Notes",
  ];

  const rows = orders.map((order) => {
    const payment = getPaymentSummary(order.totalAmount, order.advanceAmount);
    const stage = getStageMeta(order.stage).label;
    const logged = new Date(order.createdAt).toISOString().slice(0, 10);

    return [
      order.orderCode,
      logged,
      order.customerName,
      order.phone,
      order.workType,
      stage,
      payment.total,
      payment.advance,
      `${payment.advancePercent}%`,
      payment.balance,
      order.dueDate,
      order.designNotes,
    ]
      .map(escapeCsvCell)
      .join(",");
  });

  return [headers.map(escapeCsvCell).join(","), ...rows].join("\r\n");
}
