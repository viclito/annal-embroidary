import { Suspense } from "react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import QRCode from "qrcode";
import { PrintToolbar } from "@/components/admin/print-toolbar";
import { requireAdminPermission } from "@/lib/auth";
import { getOrderByIdForAdmin } from "@/lib/orders";
import {
  formatDisplayDate,
  getPaymentSummary,
  getStageMeta,
} from "@/lib/order-utils";
import { formatInr, SHOP_INFO } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Print Bill & Garment Tag — Annal Embroidery",
  robots: { index: false, follow: false },
};

async function PrintableOrder({ params }: { params: Promise<{ id: string }> }) {
  const authed = await requireAdminPermission("orders");
  if (!authed) {
    redirect("/admin");
  }

  const { id } = await params;
  const order = await getOrderByIdForAdmin(Number(id));
  if (!order) {
    notFound();
  }

  const reqHeaders = await headers();
  const host = reqHeaders.get("host") ?? "localhost:3000";
  const proto = reqHeaders.get("x-forwarded-proto") ?? "http";
  const last4 = order.phone.replace(/\D/g, "").slice(-4);
  const trackUrl = `${proto}://${host}/track?code=${encodeURIComponent(
    order.orderCode
  )}&last4=${last4}`;

  const qrDataUrl = await QRCode.toDataURL(trackUrl, {
    width: 180,
    margin: 1,
    color: { dark: "#191421", light: "#FFFFFF" },
  });

  const payment = getPaymentSummary(order.totalAmount, order.advanceAmount);
  const stageMeta = getStageMeta(order.stage);
  const loggedDate = new Date(order.createdAt).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <div className="min-h-screen bg-[#F4F1F8] px-4 py-6 print:bg-white print:p-0">
      <div className="mx-auto max-w-2xl">
        <PrintToolbar />

        {/* 1. Customer Receipt */}
        <article className="rounded-2xl border border-black/15 bg-white p-6 print:rounded-none print:border-black/40">
          <div className="flex items-start justify-between gap-4 border-b border-black/10 pb-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#583E74]">
                Customer Receipt
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#191421]">
                {SHOP_INFO.name}
              </h1>
              <p className="text-xs text-[#645975]">
                {SHOP_INFO.city}, {SHOP_INFO.state} · +91{" "}
                {SHOP_INFO.phoneDisplay}
              </p>
            </div>

            <div className="text-right">
              <p className="tabular-nums text-lg font-bold text-[#191421]">
                #{order.orderCode}
              </p>
              <p className="tabular-nums text-xs text-[#645975]">
                Date: {loggedDate}
              </p>
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-12">
            <div className="space-y-2 text-sm sm:col-span-8">
              <p>
                <span className="text-[#645975]">Customer:</span>{" "}
                <strong className="text-[#191421]">{order.customerName}</strong>{" "}
                <span className="tabular-nums text-xs text-[#645975]">
                  ({order.phone})
                </span>
              </p>
              <p>
                <span className="text-[#645975]">Work:</span>{" "}
                <strong className="text-[#191421]">{order.workType}</strong>
              </p>
              <p>
                <span className="text-[#645975]">Status:</span>{" "}
                <strong className="text-[#191421]">{stageMeta.label}</strong>
                {order.dueDate ? (
                  <span className="tabular-nums text-[#645975]">
                    {" "}
                    · Due {formatDisplayDate(order.dueDate)}
                  </span>
                ) : null}
              </p>

              <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl border border-black/10 bg-[#FAF8FC] p-3 text-center print:bg-white">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#645975]">
                    Total
                  </p>
                  <p className="tabular-nums mt-0.5 text-sm font-bold text-[#191421]">
                    {formatInr(payment.total)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#645975]">
                    Advance ({payment.advancePercent}%)
                  </p>
                  <p className="tabular-nums mt-0.5 text-sm font-bold text-[#583E74]">
                    {formatInr(payment.advance)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#645975]">
                    Balance
                  </p>
                  <p className="tabular-nums mt-0.5 text-sm font-bold text-[#191421]">
                    {formatInr(payment.balance)}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center rounded-xl border border-black/10 p-3 text-center sm:col-span-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qrDataUrl}
                alt={`QR code to track Order ${order.orderCode}`}
                className="h-28 w-28"
              />
              <p className="mt-1.5 text-[10px] font-medium text-[#645975]">
                Scan to track live order status
              </p>
            </div>
          </div>
        </article>

        {/* Dashed Cut Line */}
        <div className="my-5 flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#645975]">
          <span className="h-px flex-1 border-t border-dashed border-black/30" />
          <span>Shop Garment Tag</span>
          <span className="h-px flex-1 border-t border-dashed border-black/30" />
        </div>

        {/* 2. Shop Operator Garment Tag */}
        <article className="rounded-2xl border border-black/15 bg-white p-5 print:rounded-none print:border-black/40">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className="tabular-nums rounded bg-[#191421] px-2 py-0.5 text-xs font-bold text-white">
                  #{order.orderCode}
                </span>
                <span className="font-semibold text-[#191421]">
                  {order.customerName}
                </span>
                {order.dueDate ? (
                  <span className="tabular-nums text-xs font-semibold text-[#583E74]">
                    Due: {formatDisplayDate(order.dueDate)}
                  </span>
                ) : null}
              </div>

              <p className="font-medium text-[#191421]">{order.workType}</p>
              {order.designNotes ? (
                <p className="text-xs text-[#645975]">
                  <strong className="text-[#191421]">
                    Machine / Thread Notes:
                  </strong>{" "}
                  {order.designNotes}
                </p>
              ) : (
                <p className="text-xs text-[#645975]">
                  Machine: {SHOP_INFO.machineName}
                </p>
              )}
            </div>

            {order.referenceImageUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={order.referenceImageUrl}
                alt={`Reference for ${order.orderCode}`}
                className="h-20 w-20 shrink-0 rounded-lg border border-black/15 object-cover"
              />
            ) : null}
          </div>
        </article>
      </div>
    </div>
  );
}

export default function PrintOrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F4F1F8] text-sm text-[#645975]">
          Preparing printable receipt...
        </div>
      }
    >
      <PrintableOrder params={params} />
    </Suspense>
  );
}
