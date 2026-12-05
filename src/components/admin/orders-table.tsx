"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Download,
  ExternalLink,
  Mail,
  MessageCircle,
  Plus,
  Printer,
  X,
} from "lucide-react";
import {
  markDebtWhatsappSentAction,
  runDebtEmailRemindersNowAction,
  settleAndDeliverOrderAction,
} from "@/actions/orders";
import { OrderDetailEditor } from "@/components/admin/order-detail-editor";
import { useAdminModals } from "@/components/admin/admin-shell";
import type { Order } from "@/db/schema";
import { buildOrdersCsv } from "@/lib/csv";
import {
  formatDisplayDate,
  getPaymentSummary,
  getStageMeta,
} from "@/lib/order-utils";
import { formatInr, SHOP_INFO } from "@/lib/whatsapp";

type StageFilter =
  | "active"
  | "on_machine"
  | "ready_for_pickup"
  | "picked_up"
  | "with_debt"
  | "all";

function normalizePhoneClient(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

function buildHighlightedDebtWaHref(order: Order): string {
  const payment = getPaymentSummary(order.totalAmount, order.advanceAmount);
  const digits = order.phone.replace(/\D/g, "");
  const last4 = digits.slice(-4);
  const waTarget = digits.length === 10 ? `91${digits}` : digits;
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const trackUrl = `${origin}/track?code=${encodeURIComponent(order.orderCode)}&last4=${last4}`;
  const text = [
    `*${SHOP_INFO.name.toUpperCase()} — PAYMENT REMINDER*`,
    `Hello ${order.customerName},`,
    ``,
    `Your embroidered garment was delivered under Order *#${order.orderCode}*.`,
    `Product / Work: *${order.workType}*`,
    `Total Bill: ${formatInr(payment.total)}`,
    `Paid So Far: ${formatInr(payment.advance)} (${payment.advancePercent}%)`,
    ``,
    `⚠️ *PENDING DEBT AMOUNT: ${formatInr(payment.balance)}* ⚠️`,
    ``,
    `Kindly clear the balance via GPay / PhonePe (+91 ${SHOP_INFO.phoneDisplay}) or at our ${SHOP_INFO.city} shop.`,
    `Receipt: ${trackUrl}`,
  ].join("\n");
  return `https://wa.me/${waTarget}?text=${encodeURIComponent(text)}`;
}

export function OrdersTable({
  orders,
  workOptions,
  todayIst,
  currentSlot,
}: {
  orders: Order[];
  workOptions: string[];
  todayIst: string;
  currentSlot: "morning" | "evening";
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { openNewOrderModal } = useAdminModals();
  const searchQuery = searchParams.get("q") ?? "";

  const [filter, setFilter] = useState<StageFilter>("active");
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [isPending, startTransition] = useTransition();
  const [debtRunNotice, setDebtRunNotice] = useState<string | null>(null);

  const customerOrderCountMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const o of orders) {
      const key = o.customerId ? `id:${o.customerId}` : normalizePhoneClient(o.phone);
      map.set(key, (map.get(key) ?? 0) + 1);
    }
    return map;
  }, [orders]);

  const deliveredDebtOrders = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.stage === "picked_up" &&
          getPaymentSummary(o.totalAmount, o.advanceAmount).balance > 0
      ),
    [orders]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((ord) => {
      const bal = getPaymentSummary(ord.totalAmount, ord.advanceAmount).balance;
      const stageMatch =
        filter === "all"
          ? true
          : filter === "active"
            ? ord.stage !== "picked_up"
            : filter === "with_debt"
              ? ord.stage === "picked_up" && bal > 0
              : ord.stage === filter;
      if (!stageMatch) return false;
      if (!q) return true;
      return (
        ord.orderCode.toLowerCase().includes(q) ||
        ord.customerName.toLowerCase().includes(q) ||
        ord.phone.toLowerCase().includes(q) ||
        ord.workType.toLowerCase().includes(q)
      );
    });
  }, [filter, orders, searchQuery]);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) ?? null,
    [orders, selectedOrderId]
  );

  const selectedCustomerHistory = useMemo(() => {
    if (!selectedOrder) return [];
    const targetKey = selectedOrder.customerId
      ? `id:${selectedOrder.customerId}`
      : normalizePhoneClient(selectedOrder.phone);
    return orders.filter((o) => {
      const k = o.customerId ? `id:${o.customerId}` : normalizePhoneClient(o.phone);
      return k === targetKey;
    });
  }, [orders, selectedOrder]);

  function handleExportCsv() {
    const csv = buildOrdersCsv(filtered);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `annal-orders-${todayIst}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleQuickSettle(e: React.MouseEvent, ord: Order) {
    e.stopPropagation();
    const bal = getPaymentSummary(ord.totalAmount, ord.advanceAmount).balance;
    if (
      !window.confirm(
        bal > 0
          ? `Collect ${formatInr(bal)} and mark #${ord.orderCode} Picked Up?`
          : `Mark #${ord.orderCode} Picked Up?`
      )
    ) {
      return;
    }
    startTransition(async () => {
      await settleAndDeliverOrderAction(ord.id);
      router.refresh();
    });
  }

  function handleRunDebtEmails() {
    setDebtRunNotice(null);
    startTransition(async () => {
      const res = await runDebtEmailRemindersNowAction();
      if (res.ok) {
        setDebtRunNotice(
          `Sent ${res.sentCount ?? 0} ${res.slot} debt email(s)${
            res.skippedCount ? ` (${res.skippedCount} already sent this slot)` : ""
          }.`
        );
        router.refresh();
      } else {
        setDebtRunNotice(res.error ?? "Failed to send debt emails.");
      }
    });
  }

  function handleMarkWhatsappSent(orderId: number) {
    startTransition(async () => {
      await markDebtWhatsappSentAction(orderId);
      router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      {/* 2x/Day Delivered-With-Debt Follow-Up Queue */}
      {deliveredDebtOrders.length > 0 ? (
        <section className="rounded-2xl border border-red-200 bg-red-50/75 p-4 sm:p-5">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2 text-red-900">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <h2 className="text-sm font-semibold">
                  Delivered with Debt ({deliveredDebtOrders.length}) ·{" "}
                  {currentSlot === "morning"
                    ? "Morning Slot (1/2 Today)"
                    : "Evening Slot (2/2 Today)"}
                </h2>
              </div>
              <p className="mt-0.5 text-xs text-red-800/85">
                Auto-emailed 2×/day (10 AM &amp; 6 PM IST). Click WhatsApp below
                to send the highlighted debt message to the customer.
              </p>
            </div>

            <button
              type="button"
              onClick={handleRunDebtEmails}
              disabled={isPending}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-red-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-60"
            >
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Send Debt Emails ({currentSlot})</span>
            </button>
          </div>

          {debtRunNotice ? (
            <p className="mt-2 text-xs font-medium text-red-900">
              {debtRunNotice}
            </p>
          ) : null}

          <div className="mt-3 divide-y divide-red-200/80 rounded-xl bg-white/85 px-3.5">
            {deliveredDebtOrders.map((ord) => {
              const p = getPaymentSummary(ord.totalAmount, ord.advanceAmount);
              const sentTodayCount =
                ord.debtWhatsappDateIst === todayIst && ord.debtWhatsappSlots
                  ? ord.debtWhatsappSlots.split(",").filter(Boolean).length
                  : 0;
              const currentSent =
                ord.debtWhatsappDateIst === todayIst &&
                ord.debtWhatsappSlots.includes(currentSlot);

              return (
                <div
                  key={ord.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedOrderId(ord.id)}
                    className="text-left hover:underline"
                  >
                    <span className="tabular-nums font-bold text-[#583E74]">
                      #{ord.orderCode}
                    </span>{" "}
                    <span className="font-semibold text-[#191421]">
                      {ord.customerName}
                    </span>{" "}
                    <span className="text-[#645975]">· {ord.workType}</span>
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="tabular-nums rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-bold text-red-800">
                      Debt {formatInr(p.balance)}
                    </span>
                    <span className="tabular-nums text-[11px] text-[#645975]">
                      WhatsApp {sentTodayCount}/2 today
                    </span>
                    <a
                      href={buildHighlightedDebtWaHref(ord)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => handleMarkWhatsappSent(ord.id)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                        currentSent
                          ? "border border-[#b5a4c8]/45 bg-white text-[#645975]"
                          : "bg-emerald-700 text-white hover:bg-emerald-800"
                      }`}
                    >
                      {currentSent ? (
                        <Check className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        <MessageCircle className="h-3 w-3" aria-hidden="true" />
                      )}
                      <span>
                        {currentSent ? "Resend WhatsApp" : "Send WhatsApp"}
                      </span>
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Main Orders Table Card */}
      <section className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-lg font-semibold tracking-[-0.025em] text-[#191421]">
              Shop Orders ({filtered.length})
            </h1>
            <p className="text-xs text-[#645975]">
              Click any row to inspect details, edit billing, or view customer
              history.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#b5a4c8]/45 bg-white px-3.5 py-2 text-xs font-medium text-[#191421] hover:border-[#583E74]"
            >
              <Download className="h-3.5 w-3.5 text-[#583E74]" aria-hidden="true" />
              Export CSV
            </button>

            <button
              type="button"
              onClick={() => openNewOrderModal(null)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#583E74] px-4 py-2 text-xs font-semibold text-white hover:bg-[#462F5E]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              New Order
            </button>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          {(
            [
              ["active", "Active"],
              ["on_machine", "On Machine"],
              ["ready_for_pickup", "Ready for Pickup"],
              ["picked_up", "Picked Up"],
              ["with_debt", `With Debt (${deliveredDebtOrders.length})`],
              ["all", "All"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                filter === key
                  ? key === "with_debt"
                    ? "bg-red-700 text-white"
                    : "bg-[#583E74] text-white"
                  : "bg-[#F4F1F8] text-[#645975] hover:text-[#191421]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Orders Data Table */}
        {filtered.length === 0 ? (
          <p className="mt-5 rounded-xl bg-[#F4F1F8] p-8 text-center text-sm text-[#645975]">
            No orders match this filter. Click &ldquo;+ New Order&rdquo; to log a
            garment or switch to &ldquo;All&rdquo;.
          </p>
        ) : (
          <div className="mt-5 overflow-x-auto rounded-xl border border-[#b5a4c8]/30">
            <table className="min-w-full divide-y divide-[#b5a4c8]/25 text-left text-xs">
              <thead className="bg-[#FAF8FC] text-[10px] font-semibold uppercase tracking-[0.08em] text-[#645975]">
                <tr>
                  <th className="px-3.5 py-3">Order ID</th>
                  <th className="px-3.5 py-3">Customer</th>
                  <th className="px-3.5 py-3">Work Type</th>
                  <th className="px-3.5 py-3">Stage</th>
                  <th className="px-3.5 py-3 text-right">Total / Paid</th>
                  <th className="px-3.5 py-3 text-right">Balance</th>
                  <th className="px-3.5 py-3">Due</th>
                  <th className="px-3.5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#b5a4c8]/20 bg-white">
                {filtered.map((ord) => {
                  const p = getPaymentSummary(ord.totalAmount, ord.advanceAmount);
                  const stageMeta = getStageMeta(ord.stage);
                  const isDebt = ord.stage === "picked_up" && p.balance > 0;
                  const custKey = ord.customerId
                    ? `id:${ord.customerId}`
                    : normalizePhoneClient(ord.phone);
                  const custOrderCount = customerOrderCountMap.get(custKey) ?? 1;

                  return (
                    <tr
                      key={ord.id}
                      onClick={() => setSelectedOrderId(ord.id)}
                      className="cursor-pointer transition-colors hover:bg-[#FAF8FC]"
                    >
                      <td className="whitespace-nowrap px-3.5 py-3">
                        <div className="flex items-center gap-2">
                          {ord.referenceImageUrl ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={ord.referenceImageUrl}
                              alt=""
                              className="h-8 w-8 rounded-lg border border-[#b5a4c8]/35 object-cover"
                            />
                          ) : null}
                          <span className="tabular-nums rounded-full bg-[#583E74] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                            #{ord.orderCode}
                          </span>
                        </div>
                      </td>

                      <td className="px-3.5 py-3">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-[#191421]">
                            {ord.customerName}
                          </span>
                          {custOrderCount > 1 ? (
                            <span className="rounded-full bg-[#b5a4c8]/25 px-1.5 py-0.5 text-[10px] font-semibold text-[#462F5E]">
                              {custOrderCount}×
                            </span>
                          ) : null}
                        </div>
                        <p className="tabular-nums text-[11px] text-[#645975]">
                          {ord.phone}
                        </p>
                      </td>

                      <td className="max-w-[200px] px-3.5 py-3 text-[#191421]">
                        <p className="truncate font-medium">{ord.workType}</p>
                        {ord.designNotes ? (
                          <p className="truncate text-[11px] text-[#645975]">
                            {ord.designNotes}
                          </p>
                        ) : null}
                      </td>

                      <td className="whitespace-nowrap px-3.5 py-3">
                        <span className="rounded-full bg-[#F4F1F8] px-2.5 py-0.5 text-[11px] font-semibold text-[#583E74]">
                          {stageMeta.label}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-3.5 py-3 text-right tabular-nums">
                        <p className="font-semibold text-[#191421]">
                          {formatInr(p.total)}
                        </p>
                        <p className="text-[11px] text-[#645975]">
                          Paid {formatInr(p.advance)} ({p.advancePercent}%)
                        </p>
                      </td>

                      <td className="whitespace-nowrap px-3.5 py-3 text-right tabular-nums">
                        {p.balance > 0 ? (
                          <span
                            className={`inline-block rounded-full px-2 py-0.5 font-semibold ${
                              isDebt
                                ? "bg-red-100 text-red-700"
                                : "bg-[#F4F1F8] text-[#191421]"
                            }`}
                          >
                            {formatInr(p.balance)}
                          </span>
                        ) : (
                          <span className="text-emerald-700 font-semibold">
                            Paid
                          </span>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-3.5 py-3 tabular-nums text-[#645975]">
                        {ord.dueDate ? formatDisplayDate(ord.dueDate) : "—"}
                      </td>

                      <td
                        className="whitespace-nowrap px-3.5 py-3 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          {ord.stage !== "picked_up" ? (
                            <button
                              type="button"
                              onClick={(e) => handleQuickSettle(e, ord)}
                              disabled={isPending}
                              title="Collect balance & mark Picked Up"
                              className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#583E74]/35 bg-[#F4F1F8] px-2 text-[11px] font-semibold text-[#583E74] hover:bg-[#E8E1F0]"
                            >
                              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                              <span>Settle</span>
                            </button>
                          ) : null}

                          <Link
                            href={`/admin/print/${ord.id}`}
                            target="_blank"
                            aria-label={`Print ${ord.orderCode}`}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#b5a4c8]/40 text-[#645975] hover:border-[#583E74] hover:text-[#191421]"
                          >
                            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Slide-Over Detail & Edit Screen */}
      {selectedOrder ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Edit Order ${selectedOrder.orderCode}`}
          className="fixed inset-0 z-50 flex justify-end bg-[#191421]/40 backdrop-blur-xs"
          onClick={() => setSelectedOrderId(null)}
        >
          <div
            className="h-full w-full max-w-2xl overflow-y-auto bg-[#F4F1F8] p-5 shadow-2xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-2">
              <Link
                href={`/admin/orders/${selectedOrder.id}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#b5a4c8]/45 bg-white px-3 py-1.5 text-xs font-medium text-[#583E74] hover:border-[#583E74]"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                Open Dedicated Page
              </Link>

              <button
                type="button"
                aria-label="Close detail screen"
                onClick={() => setSelectedOrderId(null)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-white text-[#645975] shadow-2xs hover:text-[#191421]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <OrderDetailEditor
              order={selectedOrder}
              customerHistory={selectedCustomerHistory}
              workOptions={workOptions}
              onClose={() => setSelectedOrderId(null)}
              onSelectOrder={(other) => setSelectedOrderId(other.id)}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
