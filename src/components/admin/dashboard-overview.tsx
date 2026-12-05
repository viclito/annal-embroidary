"use client";

import { useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, ExternalLink } from "lucide-react";
import { updateOrderStageAction } from "@/actions/orders";
import type { Order, PricingItem } from "@/db/schema";
import {
  formatDisplayDate,
  getPaymentSummary,
  getStageMeta,
} from "@/lib/order-utils";
import { formatInr } from "@/lib/whatsapp";

const BAR_COLORS = ["#b5a4c8", "#7F629E", "#D6CBE3", "#583E74"] as const;

export function DashboardOverview({
  orders,
  items,
  todayIso,
  canOrders,
  canPrices,
}: {
  orders: Order[];
  items: PricingItem[];
  todayIso: string;
  canOrders: boolean;
  canPrices: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const activeOrders = orders.filter((o) => o.stage !== "picked_up");
  const readyOrdersCount = orders.filter(
    (o) => o.stage === "ready_for_pickup"
  ).length;
  const onMachineCount = orders.filter((o) => o.stage === "on_machine").length;

  let advancesCollected = 0;
  let pendingBalance = 0;
  for (const ord of orders) {
    const p = getPaymentSummary(ord.totalAmount, ord.advanceAmount);
    advancesCollected += p.advance;
    if (ord.stage !== "picked_up" || p.balance > 0) {
      pendingBalance += p.balance;
    }
  }

  const dueAlerts = orders.filter((ord) => {
    if (ord.stage === "picked_up" || ord.stage === "ready_for_pickup") {
      return false;
    }
    return /^\d{4}-\d{2}-\d{2}$/.test(ord.dueDate) && ord.dueDate <= todayIso;
  });

  const catMap = new Map<string, number>();
  for (const item of items) {
    catMap.set(item.category, (catMap.get(item.category) ?? 0) + 1);
  }
  const categoryCounts = Array.from(catMap.entries());

  const priceRange =
    items.length === 0
      ? { min: 0, max: 0 }
      : {
          min: Math.min(...items.map((i) => i.startingPrice)),
          max: Math.max(...items.map((i) => i.startingPrice)),
        };
  const activeCount = items.filter((item) => item.isActive).length;

  function handleMarkOrderReady(id: number) {
    startTransition(async () => {
      await updateOrderStageAction(id, "ready_for_pickup");
      router.refresh();
    });
  }

  return (
    <>
      {dueAlerts.length > 0 ? (
        <section className="rounded-2xl border border-amber-300 bg-amber-50/90 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-amber-900">
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <h2 className="text-sm font-semibold">
                Due Today / Overdue ({dueAlerts.length})
              </h2>
            </div>
            {canOrders ? (
              <Link
                href="/admin/orders"
                className="text-xs font-semibold text-amber-900 underline underline-offset-2"
              >
                View all orders
              </Link>
            ) : null}
          </div>

          <div className="mt-3 divide-y divide-amber-200/80">
            {dueAlerts.map((ord) => {
              const isOverdue = ord.dueDate < todayIso;
              return (
                <div
                  key={ord.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-2.5"
                >
                  <Link href={`/admin/orders/${ord.id}`} className="hover:underline">
                    <p className="text-sm font-semibold text-[#191421]">
                      <span className="tabular-nums text-[#583E74]">
                        #{ord.orderCode}
                      </span>{" "}
                      · {ord.customerName}
                      <span
                        className={`ml-2 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          isOverdue
                            ? "bg-red-100 text-red-700"
                            : "bg-amber-200/80 text-amber-900"
                        }`}
                      >
                        {isOverdue ? "Overdue" : "Due Today"} ·{" "}
                        {formatDisplayDate(ord.dueDate)}
                      </span>
                    </p>
                    <p className="text-xs text-[#645975]">
                      {ord.workType} · {getStageMeta(ord.stage).label}
                    </p>
                  </Link>

                  {canOrders ? (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleMarkOrderReady(ord.id)}
                      className="rounded-xl bg-[#583E74] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#462F5E]"
                    >
                      Mark Ready
                    </button>
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-4">
          <p className="text-[11px] font-medium text-[#645975]">
            Advances Collected
          </p>
          <p className="tabular-nums mt-1 text-xl font-semibold tracking-[-0.03em] text-[#583E74]">
            {formatInr(advancesCollected)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-4">
          <p className="text-[11px] font-medium text-[#645975]">
            Balance to Collect
          </p>
          <p className="tabular-nums mt-1 text-xl font-semibold tracking-[-0.03em] text-[#191421]">
            {formatInr(pendingBalance)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-4">
          <p className="text-[11px] font-medium text-[#645975]">On Machine</p>
          <p className="tabular-nums mt-1 text-xl font-semibold tracking-[-0.03em] text-[#191421]">
            {onMachineCount}
          </p>
        </div>
        <div className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-4">
          <p className="text-[11px] font-medium text-[#645975]">
            Ready for Pickup
          </p>
          <p className="tabular-nums mt-1 text-xl font-semibold tracking-[-0.03em] text-[#583E74]">
            {readyOrdersCount}
          </p>
        </div>
      </section>

      <section className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-5 sm:p-6">
        <div className="grid gap-6 md:grid-cols-12">
          <div className="md:col-span-8">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="tabular-nums text-3xl font-semibold tracking-[-0.04em] text-[#191421]">
                  {formatInr(priceRange.min)} – {formatInr(priceRange.max)}
                </p>
                <p className="mt-1 text-xs text-[#645975]">
                  Published starting price range across {categoryCounts.length}{" "}
                  categories
                </p>
              </div>

              <Link
                href="/track"
                className="inline-flex items-center gap-1 rounded-lg border border-[#b5a4c8]/45 px-2.5 py-1 text-xs font-medium text-[#191421] hover:border-[#583E74]"
              >
                Track Page
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-6">
              <div className="flex h-3 w-full overflow-hidden rounded-full bg-[#F4F1F8]">
                {categoryCounts.map(([cat, count], idx) => (
                  <div
                    key={cat}
                    style={{
                      width: `${(count / Math.max(items.length, 1)) * 100}%`,
                      backgroundColor: BAR_COLORS[idx % BAR_COLORS.length],
                    }}
                    title={`${cat}: ${count}`}
                  />
                ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
                {categoryCounts.map(([cat, count], idx) => (
                  <span
                    key={cat}
                    className="inline-flex items-center gap-1.5 text-xs text-[#645975]"
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-sm"
                      style={{
                        backgroundColor: BAR_COLORS[idx % BAR_COLORS.length],
                      }}
                    />
                    <span>{cat}</span>
                    <span className="tabular-nums font-medium text-[#191421]">
                      ({count})
                    </span>
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 border-t border-[#b5a4c8]/25 pt-4 md:col-span-4 md:grid-cols-1 md:border-l md:border-t-0 md:pl-6 md:pt-0">
            <div>
              <p className="text-xs text-[#645975]">Active Orders</p>
              <p className="tabular-nums mt-0.5 text-xl font-semibold tracking-[-0.03em] text-[#191421]">
                {activeOrders.length}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#645975]">Ready for Pickup</p>
              <p className="tabular-nums mt-0.5 text-xl font-semibold tracking-[-0.03em] text-[#583E74]">
                {readyOrdersCount}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#645975]">Shown Rates</p>
              <p className="tabular-nums mt-0.5 text-xl font-semibold tracking-[-0.03em] text-[#191421]">
                {activeCount}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold tracking-[-0.02em] text-[#191421]">
              Active Shop Queue
            </h2>
            <p className="text-xs text-[#645975]">
              Latest garments currently in progress
            </p>
          </div>
          {canOrders ? (
            <Link
              href="/admin/orders"
              className="rounded-xl bg-[#583E74] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#462F5E]"
            >
              Manage orders
            </Link>
          ) : null}
        </div>

        {activeOrders.length === 0 ? (
          <p className="mt-4 rounded-xl bg-[#F4F1F8] p-5 text-center text-xs text-[#645975]">
            No active orders yet. Click &ldquo;+ New order&rdquo; to log a
            garment and generate a tracking ID.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-[#b5a4c8]/25">
            {activeOrders.slice(0, 4).map((ord) => (
              <Link
                key={ord.id}
                href={`/admin/orders/${ord.id}`}
                className="flex w-full items-center justify-between gap-4 py-3 text-left transition-colors hover:bg-[#FAF8FC]"
              >
                <div>
                  <p className="text-sm font-medium text-[#191421]">
                    <span className="tabular-nums font-semibold text-[#583E74]">
                      #{ord.orderCode}
                    </span>{" "}
                    · {ord.customerName}
                  </p>
                  <p className="text-xs text-[#645975]">
                    {ord.workType}
                    {ord.dueDate
                      ? ` · Due ${formatDisplayDate(ord.dueDate)}`
                      : ""}
                  </p>
                </div>
                <span className="rounded-full bg-[#F4F1F8] px-2.5 py-1 text-[11px] font-semibold text-[#583E74]">
                  {getStageMeta(ord.stage).label}
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold tracking-[-0.02em] text-[#191421]">
              Rate Categories
            </h2>
            <p className="text-xs text-[#645975]">
              Select a category to edit individual starting rates
            </p>
          </div>
          {canPrices ? (
            <Link
              href="/admin/prices"
              className="rounded-xl border border-[#b5a4c8]/45 px-3.5 py-1.5 text-xs font-medium text-[#191421] hover:border-[#583E74]"
            >
              Manage prices
            </Link>
          ) : null}
        </div>

        <div className="mt-4 divide-y divide-[#b5a4c8]/25">
          {categoryCounts.map(([cat, count], idx) => {
            const catItems = items.filter((item) => item.category === cat);
            const minCatPrice = Math.min(...catItems.map((i) => i.startingPrice));
            const maxCatPrice = Math.max(...catItems.map((i) => i.startingPrice));

            return (
              <Link
                key={cat}
                href={`/admin/prices?category=${encodeURIComponent(cat)}`}
                className="flex w-full items-center justify-between gap-4 py-3.5 text-left transition-colors hover:bg-[#FAF8FC]"
              >
                <div className="flex items-center gap-3">
                  <span
                    className="h-3 w-3 shrink-0 rounded-sm"
                    style={{
                      backgroundColor: BAR_COLORS[idx % BAR_COLORS.length],
                    }}
                  />
                  <div>
                    <p className="text-sm font-medium text-[#191421]">{cat}</p>
                    <p className="tabular-nums text-xs text-[#645975]">
                      {count} {count === 1 ? "option" : "options"}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <p className="tabular-nums text-sm font-semibold text-[#191421]">
                    {minCatPrice === maxCatPrice
                      ? formatInr(minCatPrice)
                      : `${formatInr(minCatPrice)} – ${formatInr(maxCatPrice)}`}
                  </p>
                  <p className="text-[11px] font-medium text-[#583E74]">Edit →</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </>
  );
}
