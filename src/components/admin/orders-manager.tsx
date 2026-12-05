"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Download,
  MessageCircle,
  Plus,
  Printer,
  Trash2,
  X,
} from "lucide-react";
import {
  createOrderAction,
  deleteOrderAction,
  settleAndDeliverOrderAction,
  updateOrderDetailsAction,
  updateOrderStageAction,
} from "@/actions/orders";
import { ImageUploadField } from "@/components/image-upload-field";
import type { DesignItem, Order } from "@/db/schema";
import { buildOrdersCsv } from "@/lib/csv";
import {
  formatDisplayDate,
  getNextStageKey,
  getPaymentSummary,
  getStageMeta,
  ORDER_STAGES,
  toDateInputValue,
  type OrderStageKey,
} from "@/lib/order-utils";
import { formatInr, SHOP_INFO } from "@/lib/whatsapp";

export interface OrderPrefill {
  inquiryId?: number;
  customerName?: string;
  phone?: string;
  workType?: string;
  dueDate?: string;
  designNotes?: string;
  referenceImageUrl?: string;
}

function OrderCard({ order }: { order: Order }) {
  const [isPending, startTransition] = useTransition();
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stageMeta = getStageMeta(order.stage);
  const nextStage = getNextStageKey(order.stage);
  const nextStageMeta = nextStage ? getStageMeta(nextStage) : null;
  const payment = getPaymentSummary(order.totalAmount, order.advanceAmount);

  const digits = order.phone.replace(/\D/g, "");
  const last4 = digits.slice(-4);
  const waTarget = digits.length === 10 ? `91${digits}` : digits;
  const trackUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/track?code=${encodeURIComponent(order.orderCode)}&last4=${last4}`
      : `/track?code=${encodeURIComponent(order.orderCode)}&last4=${last4}`;

  const waHref = `https://wa.me/${waTarget}?text=${encodeURIComponent(
    `Hello ${order.customerName}, update from ${SHOP_INFO.name} for Order #${order.orderCode} (${order.workType}):\nStatus: ${stageMeta.label}\nTotal: ${formatInr(payment.total)} | Advance: ${formatInr(payment.advance)} (${payment.advancePercent}%) | Balance: ${formatInr(payment.balance)}\nTrack live: ${trackUrl}`
  )}`;

  function handleAdvance() {
    if (!nextStage) return;
    setError(null);
    startTransition(async () => {
      const res = await updateOrderStageAction(order.id, nextStage);
      if (!res.ok) setError(res.error ?? "Failed to update stage");
    });
  }

  function handleStageChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const next = e.target.value as OrderStageKey;
    setError(null);
    startTransition(async () => {
      const res = await updateOrderStageAction(order.id, next);
      if (!res.ok) setError(res.error ?? "Failed to update stage");
    });
  }

  function handleSavePayment(formData: FormData) {
    setError(null);
    setSavedNotice(false);
    startTransition(async () => {
      const res = await updateOrderDetailsAction(order.id, formData);
      if (res.ok) {
        setSavedNotice(true);
        setTimeout(() => setSavedNotice(false), 2000);
      } else {
        setError(res.error ?? "Failed to save payment details");
      }
    });
  }

  function handleDelete() {
    if (!window.confirm(`Delete Order #${order.orderCode}?`)) return;
    startTransition(async () => {
      await deleteOrderAction(order.id);
    });
  }

  function handleSettleAndDeliver() {
    const label =
      payment.balance > 0
        ? `Collect remaining ${formatInr(payment.balance)} and mark #${order.orderCode} Picked Up?`
        : `Mark #${order.orderCode} as Picked Up?`;
    if (!window.confirm(label)) return;
    setError(null);
    startTransition(async () => {
      const res = await settleAndDeliverOrderAction(order.id);
      if (!res.ok) setError(res.error ?? "Failed to settle order");
    });
  }

  return (
    <div className="rounded-2xl border border-[#b5a4c8]/35 bg-[#FAF8FC] p-4 sm:p-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div className="flex min-w-0 items-start gap-3.5">
          {order.referenceImageUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={order.referenceImageUrl}
              alt={`Reference for ${order.orderCode}`}
              className="h-14 w-14 shrink-0 rounded-xl border border-[#b5a4c8]/40 object-cover"
            />
          ) : null}

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="tabular-nums rounded-full bg-[#583E74] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                #{order.orderCode}
              </span>
              <span className="rounded-full bg-[#b5a4c8]/30 px-2.5 py-0.5 text-[11px] font-semibold text-[#462F5E]">
                {stageMeta.label}
              </span>
              {order.dueDate ? (
                <span className="tabular-nums text-xs text-[#645975]">
                  Due: {formatDisplayDate(order.dueDate)}
                </span>
              ) : null}
            </div>

            <p className="mt-1.5 text-sm font-semibold text-[#191421]">
              {order.customerName}{" "}
              <span className="tabular-nums font-normal text-[#645975]">
                · {order.phone}
              </span>
            </p>
            <p className="text-xs font-medium text-[#583E74]">{order.workType}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label={`Stage for ${order.orderCode}`}
            value={order.stage}
            onChange={handleStageChange}
            disabled={isPending}
            className="rounded-xl border border-[#b5a4c8]/45 bg-white px-2.5 py-1.5 text-xs font-medium text-[#191421] focus:border-[#583E74] focus:outline-none"
          >
            {ORDER_STAGES.map((st) => (
              <option key={st.key} value={st.key}>
                {st.label}
              </option>
            ))}
          </select>

          {nextStageMeta ? (
            <button
              type="button"
              onClick={handleAdvance}
              disabled={isPending}
              className="inline-flex min-h-8 items-center gap-1 rounded-xl bg-[#583E74] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#462F5E] disabled:opacity-60"
            >
              <span>{nextStageMeta.label}</span>
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </button>
          ) : null}

          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-8 items-center gap-1 rounded-xl border border-[#b5a4c8]/45 bg-white px-3 py-1.5 text-xs font-medium text-[#191421] hover:border-[#583E74]"
          >
            <MessageCircle className="h-3.5 w-3.5 text-[#583E74]" aria-hidden="true" />
            <span>Notify</span>
          </a>

          <Link
            href={`/admin/print/${order.id}`}
            target="_blank"
            className="inline-flex min-h-8 items-center gap-1 rounded-xl border border-[#b5a4c8]/45 bg-white px-3 py-1.5 text-xs font-medium text-[#191421] hover:border-[#583E74]"
          >
            <Printer className="h-3.5 w-3.5 text-[#583E74]" aria-hidden="true" />
            <span>Print</span>
          </Link>

          {order.stage !== "picked_up" ? (
            <button
              type="button"
              onClick={handleSettleAndDeliver}
              disabled={isPending}
              className="inline-flex min-h-8 items-center gap-1 rounded-xl border border-[#583E74]/35 bg-[#F4F1F8] px-3 py-1.5 text-xs font-semibold text-[#583E74] hover:bg-[#E8E1F0] disabled:opacity-60"
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {payment.balance > 0
                  ? `Collect ${formatInr(payment.balance)} & Deliver`
                  : "Mark Picked Up"}
              </span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={handleDelete}
            disabled={isPending}
            aria-label={`Delete order ${order.orderCode}`}
            className="inline-flex min-h-8 min-w-8 items-center justify-center rounded-xl border border-[#b5a4c8]/45 bg-white text-[#645975] hover:border-red-600 hover:text-red-600"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Advance % & Balance Bar + Inline Edit */}
      <form
        action={handleSavePayment}
        className="mt-4 grid gap-3 border-t border-[#b5a4c8]/25 pt-3.5 sm:grid-cols-12 sm:items-end"
      >
        <div className="sm:col-span-2">
          <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
            Total (₹)
          </label>
          <input
            name="totalAmount"
            type="number"
            min={0}
            defaultValue={order.totalAmount}
            className="tabular-nums mt-1 w-full rounded-xl border border-[#b5a4c8]/35 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#191421] focus:border-[#583E74] focus:outline-none"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
            Advance ({payment.advancePercent}%)
          </label>
          <input
            name="advanceAmount"
            type="number"
            min={0}
            defaultValue={order.advanceAmount}
            className="tabular-nums mt-1 w-full rounded-xl border border-[#b5a4c8]/35 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#583E74] focus:border-[#583E74] focus:outline-none"
          />
        </div>

        <div className="sm:col-span-2">
          <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
            Balance
          </p>
          <p className="tabular-nums mt-1.5 text-sm font-semibold text-[#191421]">
            {formatInr(payment.balance)}
          </p>
        </div>

        <div className="sm:col-span-2">
          <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
            Due Date
          </label>
          <input
            name="dueDate"
            type="date"
            defaultValue={toDateInputValue(order.dueDate)}
            className="tabular-nums mt-1 w-full rounded-xl border border-[#b5a4c8]/35 bg-white px-2.5 py-1.5 text-xs text-[#191421] focus:border-[#583E74] focus:outline-none"
          />
        </div>

        <div className="sm:col-span-3">
          <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
            Stitch / Thread Notes
          </label>
          <input
            name="designNotes"
            defaultValue={order.designNotes}
            placeholder=".dst file / thread shade"
            className="mt-1 w-full rounded-xl border border-[#b5a4c8]/35 bg-white px-2.5 py-1.5 text-xs text-[#191421] focus:border-[#583E74] focus:outline-none"
          />
        </div>

        <div className="sm:col-span-1 sm:text-right">
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex min-h-8 w-full items-center justify-center gap-1 rounded-xl border border-[#b5a4c8]/45 bg-white px-2.5 py-1.5 text-xs font-medium text-[#191421] hover:border-[#583E74]"
          >
            {savedNotice ? (
              <Check className="h-3.5 w-3.5 text-[#583E74]" aria-hidden="true" />
            ) : (
              "Save"
            )}
          </button>
        </div>
      </form>

      {error ? (
        <p className="mt-2 text-xs font-medium text-red-600">{error}</p>
      ) : null}
    </div>
  );
}

export function OrdersManager({
  orders,
  searchQuery,
  onOpenNewOrder,
}: {
  orders: Order[];
  searchQuery: string;
  onOpenNewOrder: () => void;
}) {
  const [stageFilter, setStageFilter] = useState<string>("active");

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      const stageMatch =
        stageFilter === "all"
          ? true
          : stageFilter === "active"
            ? order.stage !== "picked_up"
            : order.stage === stageFilter;
      if (!stageMatch) return false;
      if (!q) return true;
      return (
        order.orderCode.toLowerCase().includes(q) ||
        order.customerName.toLowerCase().includes(q) ||
        order.phone.toLowerCase().includes(q) ||
        order.workType.toLowerCase().includes(q)
      );
    });
  }, [orders, searchQuery, stageFilter]);

  function handleExportCsv() {
    const csv = buildOrdersCsv(filtered);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const today = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `annal-orders-${today}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-5 sm:p-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-lg font-semibold tracking-[-0.025em] text-[#191421]">
            Shop Orders ({filtered.length})
          </h1>
          <p className="text-xs text-[#645975]">
            Use auto Order IDs or your paper bill numbers. Updates appear live
            on /track.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {filtered.length > 0 ? (
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[#b5a4c8]/45 bg-white px-3.5 py-1.5 text-xs font-medium text-[#191421] hover:border-[#583E74]"
            >
              <Download className="h-3.5 w-3.5 text-[#583E74]" aria-hidden="true" />
              Export CSV
            </button>
          ) : null}

          <button
            type="button"
            onClick={onOpenNewOrder}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-[#583E74] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#462F5E]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            New Order
          </button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {[
          { key: "active", label: "Active" },
          { key: "on_machine", label: "On Machine" },
          { key: "ready_for_pickup", label: "Ready for Pickup" },
          { key: "picked_up", label: "Picked Up" },
          { key: "all", label: "All" },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setStageFilter(tab.key)}
            className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
              stageFilter === tab.key
                ? "bg-[#583E74] text-white"
                : "bg-[#F4F1F8] text-[#645975] hover:text-[#191421]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="mt-5 space-y-3">
        {filtered.length === 0 ? (
          <p className="rounded-xl bg-[#F4F1F8] p-8 text-center text-sm text-[#645975]">
            No orders match this view yet. Click &ldquo;New Order&rdquo; to log
            a garment.
          </p>
        ) : (
          filtered.map((order) => <OrderCard key={order.id} order={order} />)
        )}
      </div>
    </section>
  );
}

export function NewOrderModal({
  nextOrderCode,
  workOptions,
  designs,
  prefill,
  onClose,
}: {
  nextOrderCode: string;
  workOptions: string[];
  designs: DesignItem[];
  prefill: OrderPrefill | null;
  onClose: () => void;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [totalVal, setTotalVal] = useState("1500");
  const [advanceVal, setAdvanceVal] = useState("500");
  const [notesVal, setNotesVal] = useState(prefill?.designNotes ?? "");
  const [photoVal, setPhotoVal] = useState(prefill?.referenceImageUrl ?? "");
  const [photoResetKey, setPhotoResetKey] = useState(0);

  const preview = getPaymentSummary(
    Number(totalVal) || 0,
    Number(advanceVal) || 0
  );

  const prefillWorkType = prefill?.workType;
  const dropdownWorkOptions = [
    ...(prefillWorkType && !workOptions.includes(prefillWorkType)
      ? [prefillWorkType]
      : []),
    ...workOptions,
    "Other Custom Embroidery",
  ];

  function handleSelectDesign(e: React.ChangeEvent<HTMLSelectElement>) {
    const code = e.target.value;
    if (!code) return;
    const match = designs.find((d) => d.designCode === code);
    if (!match) return;
    const prefix = `[${match.designCode}] ${match.title}`;
    const fullNote = match.threadNotes ? `${prefix} — ${match.threadNotes}` : prefix;
    setNotesVal(fullNote);
    if (match.imageUrl && !photoVal) {
      setPhotoVal(match.imageUrl);
      setPhotoResetKey((k) => k + 1);
    }
  }

  function handleSubmit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const res = await createOrderAction(formData);
      if (res.ok) {
        onClose();
      } else {
        setError(res.error ?? "Failed to create order");
      }
    });
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-order-title"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#191421]/35 p-4 backdrop-blur-xs"
    >
      <div className="my-auto w-full max-w-xl rounded-2xl border border-[#b5a4c8]/40 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h2
            id="new-order-title"
            className="text-lg font-semibold tracking-[-0.025em] text-[#191421]"
          >
            Log New Embroidery Order
          </h2>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#645975] hover:bg-[#F4F1F8]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form action={handleSubmit} className="mt-5 space-y-4">
          {prefill?.inquiryId ? (
            <input type="hidden" name="inquiryId" value={prefill.inquiryId} />
          ) : null}

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
                Order ID / Bill No.
              </label>
              <input
                name="orderCode"
                required
                defaultValue={nextOrderCode}
                placeholder="ANN-1001 or Bill #"
                className="tabular-nums mt-1 w-full rounded-xl border border-[#b5a4c8]/40 bg-[#F4F1F8] px-3 py-2.5 text-sm font-semibold uppercase text-[#191421] focus:border-[#583E74] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
                Customer Name
              </label>
              <input
                name="customerName"
                required
                defaultValue={prefill?.customerName ?? ""}
                placeholder="e.g. Kavitha"
                className="mt-1 w-full rounded-xl border border-[#b5a4c8]/40 bg-[#F4F1F8] px-3 py-2.5 text-sm text-[#191421] focus:border-[#583E74] focus:bg-white focus:outline-none"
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
                defaultValue={prefill?.phone ?? ""}
                placeholder="10-digit mobile"
                className="tabular-nums mt-1 w-full rounded-xl border border-[#b5a4c8]/40 bg-[#F4F1F8] px-3 py-2.5 text-sm text-[#191421] focus:border-[#583E74] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="new-order-work-type"
                className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#645975]"
              >
                Work Type
              </label>
              <select
                id="new-order-work-type"
                name="workType"
                required
                defaultValue={prefill?.workType ?? dropdownWorkOptions[0] ?? "Other Custom Embroidery"}
                className="mt-1 w-full rounded-xl border border-[#b5a4c8]/40 bg-[#F4F1F8] px-3 py-2.5 text-sm text-[#191421] focus:border-[#583E74] focus:bg-white focus:outline-none"
              >
                {dropdownWorkOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="new-order-due-date"
                className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#645975]"
              >
                Due Date
              </label>
              <input
                id="new-order-due-date"
                name="dueDate"
                type="date"
                defaultValue={toDateInputValue(prefill?.dueDate ?? "")}
                className="tabular-nums mt-1 w-full rounded-xl border border-[#b5a4c8]/40 bg-[#F4F1F8] px-3 py-2.5 text-sm text-[#191421] focus:border-[#583E74] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-3 rounded-2xl bg-[#F4F1F8] p-3.5 sm:grid-cols-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
                Total Amount (₹)
              </label>
              <input
                name="totalAmount"
                type="number"
                min={0}
                required
                value={totalVal}
                onChange={(e) => setTotalVal(e.target.value)}
                className="tabular-nums mt-1 w-full rounded-xl border border-[#b5a4c8]/40 bg-white px-3 py-2 text-sm font-semibold text-[#191421] focus:border-[#583E74] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
                Advance Paid (₹)
              </label>
              <input
                name="advanceAmount"
                type="number"
                min={0}
                required
                value={advanceVal}
                onChange={(e) => setAdvanceVal(e.target.value)}
                className="tabular-nums mt-1 w-full rounded-xl border border-[#b5a4c8]/40 bg-white px-3 py-2 text-sm font-semibold text-[#583E74] focus:border-[#583E74] focus:outline-none"
              />
            </div>

            <div className="flex flex-col justify-center">
              <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
                Preview ({preview.advancePercent}% Paid)
              </p>
              <p className="tabular-nums mt-1 text-sm font-semibold text-[#191421]">
                Balance: {formatInr(preview.balance)}
              </p>
            </div>
          </div>

          {designs.length > 0 ? (
            <div>
              <label
                htmlFor="new-order-design-code"
                className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#645975]"
              >
                Saved Design Code (Optional)
              </label>
              <select
                id="new-order-design-code"
                defaultValue=""
                onChange={handleSelectDesign}
                className="mt-1 w-full rounded-xl border border-[#b5a4c8]/40 bg-[#F4F1F8] px-3 py-2.5 text-sm text-[#191421] focus:border-[#583E74] focus:bg-white focus:outline-none"
              >
                <option value="">Select a saved pattern to autofill notes...</option>
                {designs.map((d) => (
                  <option key={d.id} value={d.designCode}>
                    {d.designCode} — {d.title}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <ImageUploadField
            key={photoResetKey}
            name="referenceImageUrl"
            folder="orders"
            label="Garment / Design Photo (Optional)"
            initialUrl={photoVal}
            onUrlChange={setPhotoVal}
          />

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
              Machine / Thread Notes (Optional)
            </label>
            <input
              name="designNotes"
              value={notesVal}
              onChange={(e) => setNotesVal(e.target.value)}
              placeholder=".dst file name, thread colour shades, frame notes"
              className="mt-1 w-full rounded-xl border border-[#b5a4c8]/40 bg-[#F4F1F8] px-3 py-2.5 text-sm text-[#191421] focus:border-[#583E74] focus:bg-white focus:outline-none"
            />
          </div>

          {error ? (
            <p className="text-xs font-medium text-red-600">{error}</p>
          ) : null}

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#b5a4c8]/40 px-4 py-2 text-sm font-medium text-[#645975] hover:text-[#191421]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="rounded-xl bg-[#583E74] px-5 py-2 text-sm font-medium text-white hover:bg-[#462F5E] disabled:opacity-60"
            >
              {isPending ? "Saving..." : "Create Order"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
