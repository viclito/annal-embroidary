"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  History,
  Mail,
  MessageCircle,
  Printer,
  Trash2,
} from "lucide-react";
import {
  deleteOrderAction,
  deliverWithDebtAction,
  markDebtWhatsappSentAction,
  sendOrderDebtEmailNowAction,
  settleAndDeliverOrderAction,
  updateOrderFullAction,
} from "@/actions/orders";
import { ImageUploadField } from "@/components/image-upload-field";
import type { NotificationLog, Order } from "@/db/schema";
import {
  formatDisplayDate,
  getPaymentSummary,
  getStageMeta,
  ORDER_STAGES,
  toDateInputValue,
} from "@/lib/order-utils";
import { formatInr, SHOP_INFO } from "@/lib/whatsapp";

function buildStandardWaHref(order: Order): string {
  const payment = getPaymentSummary(order.totalAmount, order.advanceAmount);
  const stageMeta = getStageMeta(order.stage);
  const digits = order.phone.replace(/\D/g, "");
  const last4 = digits.slice(-4);
  const waTarget = digits.length === 10 ? `91${digits}` : digits;
  const origin =
    typeof window !== "undefined" ? window.location.origin : "";
  const trackUrl = `${origin}/track?code=${encodeURIComponent(order.orderCode)}&last4=${last4}`;
  return `https://wa.me/${waTarget}?text=${encodeURIComponent(
    `Hello ${order.customerName}, update from ${SHOP_INFO.name} for Order #${order.orderCode} (${order.workType}):\nStatus: ${stageMeta.label}\nTotal: ${formatInr(payment.total)} | Advance: ${formatInr(payment.advance)} (${payment.advancePercent}%) | Balance: ${formatInr(payment.balance)}\nTrack live: ${trackUrl}`
  )}`;
}

function buildHighlightedDebtWaHref(order: Order): string {
  const payment = getPaymentSummary(order.totalAmount, order.advanceAmount);
  const digits = order.phone.replace(/\D/g, "");
  const last4 = digits.slice(-4);
  const waTarget = digits.length === 10 ? `91${digits}` : digits;
  const origin =
    typeof window !== "undefined" ? window.location.origin : "";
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
    `Please clear the balance via GPay / PhonePe (+91 ${SHOP_INFO.phoneDisplay}) or at our ${SHOP_INFO.city} shop.`,
    `Receipt: ${trackUrl}`,
  ].join("\n");
  return `https://wa.me/${waTarget}?text=${encodeURIComponent(text)}`;
}

export function OrderDetailEditor({
  order,
  customerHistory,
  workOptions,
  logs = [],
  onClose,
  onSelectOrder,
}: {
  order: Order;
  customerHistory: Order[];
  workOptions: string[];
  logs?: NotificationLog[];
  onClose?: () => void;
  onSelectOrder?: (order: Order) => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [totalVal, setTotalVal] = useState(String(order.totalAmount));
  const [advanceVal, setAdvanceVal] = useState(String(order.advanceAmount));
  const [photoVal, setPhotoVal] = useState(order.referenceImageUrl);

  const livePayment = getPaymentSummary(
    Number(totalVal) || 0,
    Number(advanceVal) || 0
  );
  const savedPayment = getPaymentSummary(order.totalAmount, order.advanceAmount);
  const isDeliveredWithDebt =
    order.stage === "picked_up" && savedPayment.balance > 0;

  const workList = workOptions.includes(order.workType)
    ? workOptions
    : [order.workType, ...workOptions];

  function handleSaveFull(formData: FormData) {
    setError(null);
    setSavedNotice(null);
    startTransition(async () => {
      const res = await updateOrderFullAction(order.id, formData);
      if (res.ok) {
        setSavedNotice("Order updated & saved.");
        router.refresh();
      } else {
        setError(res.error ?? "Failed to update order.");
      }
    });
  }

  function handleSettleAndDeliver() {
    if (
      !window.confirm(
        savedPayment.balance > 0
          ? `Collect ${formatInr(savedPayment.balance)} and mark #${order.orderCode} Picked Up?`
          : `Mark #${order.orderCode} Picked Up?`
      )
    ) {
      return;
    }
    setError(null);
    startTransition(async () => {
      const res = await settleAndDeliverOrderAction(order.id);
      if (res.ok) {
        setAdvanceVal(String(order.totalAmount));
        setSavedNotice("Collected & delivered.");
        router.refresh();
      } else {
        setError(res.error ?? "Failed to settle order.");
      }
    });
  }

  function handleDeliverWithDebt() {
    if (
      !window.confirm(
        `Mark #${order.orderCode} Picked Up while keeping ${formatInr(savedPayment.balance)} as customer debt?`
      )
    ) {
      return;
    }
    setError(null);
    startTransition(async () => {
      const res = await deliverWithDebtAction(order.id);
      if (res.ok) {
        setSavedNotice("Delivered with debt tracked (2×/day reminders active).");
        router.refresh();
      } else {
        setError(res.error ?? "Failed to update order.");
      }
    });
  }

  function handleSendDebtEmail() {
    setError(null);
    startTransition(async () => {
      const res = await sendOrderDebtEmailNowAction(order.id);
      if (res.ok) {
        setSavedNotice("Debt reminder email sent.");
        router.refresh();
      } else {
        setError(res.error ?? "Failed to send email.");
      }
    });
  }

  function handleWhatsappDebtSent() {
    startTransition(async () => {
      await markDebtWhatsappSentAction(order.id);
      router.refresh();
    });
  }

  function handleDelete() {
    if (!window.confirm(`Delete Order #${order.orderCode} permanently?`)) return;
    startTransition(async () => {
      const res = await deleteOrderAction(order.id);
      if (res.ok) {
        if (onClose) {
          onClose();
        } else {
          router.push("/admin/orders");
        }
        router.refresh();
      } else {
        setError(res.error ?? "Failed to delete order.");
      }
    });
  }

  return (
    <div className="space-y-5">
      {/* Header Summary */}
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-[#b5a4c8]/35 bg-[#FAF8FC] p-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="tabular-nums rounded-full bg-[#583E74] px-3 py-0.5 text-xs font-semibold text-white">
              #{order.orderCode}
            </span>
            <span className="rounded-full bg-[#b5a4c8]/30 px-2.5 py-0.5 text-xs font-semibold text-[#462F5E]">
              {getStageMeta(order.stage).label}
            </span>
            {isDeliveredWithDebt ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700">
                <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                Debt {formatInr(savedPayment.balance)}
              </span>
            ) : null}
          </div>
          <h2 className="mt-2 text-lg font-semibold text-[#191421]">
            {order.customerName} ·{" "}
            <span className="tabular-nums font-normal text-[#645975]">
              {order.phone}
            </span>
          </h2>
          {order.customerEmail ? (
            <p className="text-xs text-[#645975]">{order.customerEmail}</p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={
              isDeliveredWithDebt
                ? buildHighlightedDebtWaHref(order)
                : buildStandardWaHref(order)
            }
            target="_blank"
            rel="noopener noreferrer"
            onClick={isDeliveredWithDebt ? handleWhatsappDebtSent : undefined}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
              isDeliveredWithDebt
                ? "bg-red-600 text-white hover:bg-red-700"
                : "border border-[#b5a4c8]/45 bg-white text-[#191421] hover:border-[#583E74]"
            }`}
          >
            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {isDeliveredWithDebt ? "WhatsApp Debt Reminder" : "WhatsApp Update"}
            </span>
          </a>

          {isDeliveredWithDebt ? (
            <button
              type="button"
              onClick={handleSendDebtEmail}
              disabled={isPending}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-red-300 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-60"
            >
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Email Debt Alert</span>
            </button>
          ) : null}

          <Link
            href={`/admin/print/${order.id}`}
            target="_blank"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[#b5a4c8]/45 bg-white px-3 py-1.5 text-xs font-medium text-[#191421] hover:border-[#583E74]"
          >
            <Printer className="h-3.5 w-3.5 text-[#583E74]" aria-hidden="true" />
            <span>Print Bill</span>
          </Link>
        </div>
      </div>

      {/* Counter Delivery Actions */}
      {order.stage !== "picked_up" ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#583E74]/25 bg-[#F4F1F8] p-3.5">
          <p className="text-xs font-medium text-[#191421]">
            Ready at counter? Choose full settlement or deliver with remaining
            debt.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isPending}
              onClick={handleSettleAndDeliver}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#583E74] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#462F5E] disabled:opacity-60"
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {savedPayment.balance > 0
                  ? `Collect ${formatInr(savedPayment.balance)} & Deliver`
                  : "Mark Picked Up"}
              </span>
            </button>

            {savedPayment.balance > 0 ? (
              <button
                type="button"
                disabled={isPending}
                onClick={handleDeliverWithDebt}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-60"
              >
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  Deliver with Debt ({formatInr(savedPayment.balance)})
                </span>
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Full Edit Form */}
      <form
        key={order.id}
        action={handleSaveFull}
        className="space-y-4 rounded-2xl border border-[#b5a4c8]/30 bg-white p-5"
      >
        <h3 className="text-sm font-semibold text-[#191421]">
          Edit Order Details &amp; Billing
        </h3>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
              Customer Name
            </label>
            <input
              name="customerName"
              required
              defaultValue={order.customerName}
              className="mt-1 w-full rounded-xl border border-[#b5a4c8]/40 bg-[#F4F1F8] px-3 py-2 text-sm text-[#191421] focus:border-[#583E74] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
              Phone / WhatsApp
            </label>
            <input
              name="phone"
              type="tel"
              required
              defaultValue={order.phone}
              className="tabular-nums mt-1 w-full rounded-xl border border-[#b5a4c8]/40 bg-[#F4F1F8] px-3 py-2 text-sm text-[#191421] focus:border-[#583E74] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
              Customer Email
            </label>
            <input
              name="customerEmail"
              type="email"
              defaultValue={order.customerEmail}
              placeholder="name@gmail.com"
              className="mt-1 w-full rounded-xl border border-[#b5a4c8]/40 bg-[#F4F1F8] px-3 py-2 text-sm text-[#191421] focus:border-[#583E74] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
              Work Type
            </label>
            <select
              name="workType"
              defaultValue={order.workType}
              className="mt-1 w-full rounded-xl border border-[#b5a4c8]/40 bg-[#F4F1F8] px-3 py-2 text-sm text-[#191421] focus:border-[#583E74] focus:bg-white focus:outline-none"
            >
              {workList.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
              Stage
            </label>
            <select
              name="stage"
              defaultValue={order.stage}
              className="mt-1 w-full rounded-xl border border-[#b5a4c8]/40 bg-[#F4F1F8] px-3 py-2 text-sm font-medium text-[#191421] focus:border-[#583E74] focus:bg-white focus:outline-none"
            >
              {ORDER_STAGES.map((st) => (
                <option key={st.key} value={st.key}>
                  {st.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-3 rounded-2xl bg-[#F4F1F8] p-3.5 sm:grid-cols-4">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
              Total (₹)
            </label>
            <input
              name="totalAmount"
              type="number"
              min={0}
              value={totalVal}
              onChange={(e) => setTotalVal(e.target.value)}
              className="tabular-nums mt-1 w-full rounded-xl border border-[#b5a4c8]/40 bg-white px-3 py-2 text-sm font-semibold text-[#191421] focus:border-[#583E74] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
              Advance Paid ({livePayment.advancePercent}%)
            </label>
            <input
              name="advanceAmount"
              type="number"
              min={0}
              value={advanceVal}
              onChange={(e) => setAdvanceVal(e.target.value)}
              className="tabular-nums mt-1 w-full rounded-xl border border-[#b5a4c8]/40 bg-white px-3 py-2 text-sm font-semibold text-[#583E74] focus:border-[#583E74] focus:outline-none"
            />
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
              Balance
            </p>
            <p
              className={`tabular-nums mt-2 text-base font-bold ${
                livePayment.balance > 0 ? "text-red-700" : "text-[#191421]"
              }`}
            >
              {formatInr(livePayment.balance)}
            </p>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
              Due Date
            </label>
            <input
              name="dueDate"
              type="date"
              defaultValue={toDateInputValue(order.dueDate)}
              className="tabular-nums mt-1 w-full rounded-xl border border-[#b5a4c8]/40 bg-white px-3 py-2 text-sm text-[#191421] focus:border-[#583E74] focus:outline-none"
            />
          </div>
        </div>

        <ImageUploadField
          name="referenceImageUrl"
          folder="orders"
          label="Garment / Design Photo"
          initialUrl={photoVal}
          onUrlChange={setPhotoVal}
        />

        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
            Stitch / Thread Notes
          </label>
          <textarea
            name="designNotes"
            rows={2}
            defaultValue={order.designNotes}
            placeholder=".dst file / thread shade / frame instructions"
            className="mt-1 w-full rounded-xl border border-[#b5a4c8]/40 bg-[#F4F1F8] px-3 py-2 text-sm text-[#191421] focus:border-[#583E74] focus:bg-white focus:outline-none"
          />
        </div>

        {error ? (
          <p className="text-xs font-medium text-red-600">{error}</p>
        ) : null}
        {savedNotice ? (
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#583E74]">
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            {savedNotice}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={handleDelete}
            disabled={isPending}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-3.5 py-2 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Delete Order
          </button>

          <button
            type="submit"
            disabled={isPending}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#583E74] px-5 py-2 text-sm font-semibold text-white hover:bg-[#462F5E] disabled:opacity-60"
          >
            {isPending ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>

      {/* Customer Past Order History */}
      <section className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-[#583E74]" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-[#191421]">
              Customer Order History ({customerHistory.length})
            </h3>
          </div>
          <Link
            href="/admin/customers"
            className="text-xs font-medium text-[#583E74] hover:underline"
          >
            All Customers
          </Link>
        </div>

        <div className="mt-3 divide-y divide-[#b5a4c8]/25">
          {customerHistory.map((hist) => {
            const p = getPaymentSummary(hist.totalAmount, hist.advanceAmount);
            const isCurrent = hist.id === order.id;
            return (
              <div
                key={hist.id}
                className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-xs"
              >
                <div>
                  <p className="font-semibold text-[#191421]">
                    <span className="tabular-nums text-[#583E74]">
                      #{hist.orderCode}
                    </span>
                    {isCurrent ? (
                      <span className="ml-2 rounded-full bg-[#b5a4c8]/30 px-2 py-0.5 text-[10px] text-[#462F5E]">
                        Current
                      </span>
                    ) : null}
                    <span className="ml-2 font-normal text-[#645975]">
                      · {getStageMeta(hist.stage).label}
                      {hist.dueDate
                        ? ` · Due ${formatDisplayDate(hist.dueDate)}`
                        : ""}
                    </span>
                  </p>
                  <p className="mt-0.5 text-[#645975]">{hist.workType}</p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right tabular-nums">
                    <p className="font-semibold text-[#191421]">
                      {formatInr(p.total)}
                    </p>
                    <p
                      className={
                        p.balance > 0 ? "font-semibold text-red-700" : "text-[#645975]"
                      }
                    >
                      {p.balance > 0 ? `Bal ${formatInr(p.balance)}` : "Paid"}
                    </p>
                  </div>
                  {!isCurrent ? (
                    onSelectOrder ? (
                      <button
                        type="button"
                        onClick={() => onSelectOrder(hist)}
                        className="rounded-lg border border-[#b5a4c8]/45 px-2.5 py-1 font-medium text-[#191421] hover:border-[#583E74]"
                      >
                        View
                      </button>
                    ) : (
                      <Link
                        href={`/admin/orders/${hist.id}`}
                        className="rounded-lg border border-[#b5a4c8]/45 px-2.5 py-1 font-medium text-[#191421] hover:border-[#583E74]"
                      >
                        View
                      </Link>
                    )
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Notification Log Trail */}
      {logs.length > 0 ? (
        <section className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-5">
          <h3 className="text-sm font-semibold text-[#191421]">
            Email &amp; WhatsApp Notification Log
          </h3>
          <div className="mt-3 divide-y divide-[#b5a4c8]/20 text-xs">
            {logs.map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2"
              >
                <div>
                  <span className="rounded bg-[#F4F1F8] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#583E74]">
                    {log.channel}
                  </span>
                  <span className="ml-2 font-medium text-[#191421]">
                    {log.subject || log.eventType}
                  </span>
                  <span className="ml-1.5 text-[#645975]">→ {log.recipient}</span>
                  {log.errorMessage ? (
                    <p className="mt-0.5 text-[11px] text-red-600">
                      {log.errorMessage}
                    </p>
                  ) : null}
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    log.status === "sent"
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-red-50 text-red-700"
                  }`}
                >
                  {log.status}
                </span>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
