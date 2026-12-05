"use client";

import { useActionState } from "react";
import { Check, MessageCircle, Search } from "lucide-react";
import { trackOrderAction, type TrackOrderState } from "@/actions/orders";
import { useLanguage } from "@/components/language-provider";
import {
  formatDisplayDate,
  ORDER_STAGES,
  type TrackedOrderView,
} from "@/lib/order-utils";
import { buildWhatsAppUrl, formatInr, SHOP_INFO } from "@/lib/whatsapp";

export function OrderTracker({
  initialCode = "",
  initialLast4 = "",
  initialOrder = null,
}: {
  initialCode?: string;
  initialLast4?: string;
  initialOrder?: TrackedOrderView | null;
}) {
  const { t } = useLanguage();
  const initialState: TrackOrderState = initialOrder
    ? { searched: true, order: initialOrder }
    : {};

  const [state, formAction, isPending] = useActionState(
    trackOrderAction,
    initialState
  );

  const order = state.order ?? null;
  const currentStageIndex = order
    ? ORDER_STAGES.findIndex((s) => s.key === order.stage)
    : -1;
  const localizedStageMeta =
    currentStageIndex >= 0
      ? t.track.stages[currentStageIndex]
      : t.track.stages[0];
  const trackerSteps = t.track.stages.slice(0, 5);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-8 sm:py-20">
      <div className="text-center">
        <span className="inline-flex rounded-full bg-[var(--surface)] px-3 py-1 text-xs font-medium text-[var(--accent)]">
          {t.track.badge}
        </span>
        <h1 className="display-tight mt-4 text-3xl font-semibold text-[var(--ink)] sm:text-5xl">
          {t.track.heading}
        </h1>
        <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-[var(--muted)] sm:text-base">
          {t.track.sub}
        </p>
      </div>

      <form
        action={formAction}
        className="mt-9 rounded-[28px] border border-[#b5a4c8]/35 bg-[var(--surface)] p-5 sm:p-7"
      >
        <div className="grid gap-4 sm:grid-cols-12 sm:items-end">
          <div className="sm:col-span-5">
            <label
              htmlFor="orderCode"
              className="block text-xs font-medium text-[var(--ink)]"
            >
              {t.track.orderIdLabel}
            </label>
            <input
              id="orderCode"
              name="orderCode"
              type="text"
              required
              defaultValue={initialCode}
              placeholder={t.track.orderIdPh}
              className="mt-1.5 w-full rounded-2xl border border-[#b5a4c8]/40 bg-white px-4 py-3 text-sm font-medium uppercase text-[var(--ink)] placeholder:normal-case placeholder:text-[var(--muted)]/55 focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div className="sm:col-span-4">
            <label
              htmlFor="phoneLast4"
              className="block text-xs font-medium text-[var(--ink)]"
            >
              {t.track.last4Label}
            </label>
            <input
              id="phoneLast4"
              name="phoneLast4"
              type="text"
              inputMode="numeric"
              maxLength={4}
              required
              defaultValue={initialLast4}
              placeholder={t.track.last4Ph}
              className="tabular-nums mt-1.5 w-full rounded-2xl border border-[#b5a4c8]/40 bg-white px-4 py-3 text-sm font-medium text-[var(--ink)] placeholder:text-[var(--muted)]/55 focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              {isPending ? t.track.checkingBtn : t.track.checkBtn}
            </button>
          </div>
        </div>

        {state.error ? (
          <p className="mt-3 text-xs font-medium text-red-600">{state.error}</p>
        ) : null}
      </form>

      {order && localizedStageMeta ? (
        <div className="mt-8 space-y-6">
          <div className="rounded-[28px] border border-[#b5a4c8]/35 bg-white p-6 shadow-[0_12px_36px_-16px_rgba(88,62,116,0.12)] sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--hairline)] pb-5">
              <div>
                <p className="tabular-nums text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">
                  {t.track.orderWord} #{order.orderCode}
                </p>
                <h2 className="mt-1 text-2xl font-semibold tracking-[-0.03em] text-[var(--ink)]">
                  {order.workType}
                </h2>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  {t.track.forWord} {order.customerName}
                  {order.dueDate
                    ? ` · ${t.track.expectedWord}: ${formatDisplayDate(order.dueDate)}`
                    : ""}
                </p>
              </div>

              <span className="inline-flex items-center rounded-full bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-white">
                {localizedStageMeta.label}
              </span>
            </div>

            <div className="mt-6">
              <p className="text-xs font-medium text-[var(--muted)]">
                {localizedStageMeta.description}
              </p>

              <ol className="mt-5 grid gap-3 sm:grid-cols-5">
                {trackerSteps.map((step, idx) => {
                  const completed =
                    currentStageIndex > idx || order.stage === "picked_up";
                  const current = currentStageIndex === idx;

                  return (
                    <li
                      key={step.key}
                      className={`rounded-2xl border p-3 transition-colors ${
                        current
                          ? "border-[var(--accent)] bg-[var(--surface)]"
                          : completed
                            ? "border-[#b5a4c8]/40 bg-[#FAF8FC]"
                            : "border-[var(--hairline)] bg-white opacity-60"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`tabular-nums flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-semibold ${
                            completed || current
                              ? "bg-[var(--accent)] text-white"
                              : "bg-[var(--surface)] text-[var(--muted)]"
                          }`}
                        >
                          {completed ? (
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            idx + 1
                          )}
                        </span>
                      </div>
                      <p className="mt-2.5 text-xs font-semibold text-[var(--ink)]">
                        {step.label}
                      </p>
                    </li>
                  );
                })}
              </ol>
            </div>

            <div className="mt-7 rounded-2xl border border-[#b5a4c8]/35 bg-[var(--surface)] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[var(--ink)]">
                  {t.track.paymentTitle}
                </h3>
                {order.payment.isFullyPaid ? (
                  <span className="rounded-full bg-[var(--accent)] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    {t.track.fullyPaid}
                  </span>
                ) : (
                  <span className="tabular-nums rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent)]">
                    {order.payment.advancePercent}% {t.track.advancePaidLabel}
                  </span>
                )}
              </div>

              <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[#b5a4c8]/30">
                <div
                  className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-500"
                  style={{ width: `${order.payment.advancePercent}%` }}
                />
              </div>

              <dl className="mt-4 grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl bg-white p-3.5">
                  <dt className="text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--muted)]">
                    {t.track.totalLabel}
                  </dt>
                  <dd className="tabular-nums mt-1 text-lg font-semibold text-[var(--ink)]">
                    {formatInr(order.payment.total)}
                  </dd>
                </div>

                <div className="rounded-xl bg-white p-3.5">
                  <dt className="text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--muted)]">
                    {t.track.advanceLabel} ({order.payment.advancePercent}%)
                  </dt>
                  <dd className="tabular-nums mt-1 text-lg font-semibold text-[var(--accent)]">
                    {formatInr(order.payment.advance)}
                  </dd>
                </div>

                <div className="rounded-xl bg-white p-3.5">
                  <dt className="text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--muted)]">
                    {t.track.balanceLabel}
                  </dt>
                  <dd className="tabular-nums mt-1 text-lg font-semibold text-[var(--ink)]">
                    {formatInr(order.payment.balance)}
                  </dd>
                </div>
              </dl>
            </div>

            {order.referenceImageUrl ? (
              <div className="mt-6 flex items-center gap-4 rounded-2xl border border-[var(--hairline)] p-3.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={order.referenceImageUrl}
                  alt={`Reference for ${order.orderCode}`}
                  className="h-16 w-16 shrink-0 rounded-xl object-cover"
                />
                <div>
                  <p className="text-xs font-semibold text-[var(--ink)]">
                    {t.track.refTitle}
                  </p>
                  <p className="text-xs text-[var(--muted)]">
                    {t.track.refSub}
                  </p>
                </div>
              </div>
            ) : null}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--hairline)] pt-5">
              <p className="text-xs text-[var(--muted)]">
                {t.track.helpPrompt}
              </p>
              <a
                href={buildWhatsAppUrl(
                  `Hello ${SHOP_INFO.name}, checking on Order #${order.orderCode} (${order.workType}).`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[var(--accent)] px-5 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)]"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                {t.track.askWa}
              </a>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
