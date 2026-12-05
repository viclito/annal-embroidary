import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { MobileActionBar } from "@/components/storefront/mobile-bar";
import { Navbar } from "@/components/storefront/navbar";
import { OrderTracker } from "@/components/tracking/order-tracker";
import { lookupOrderForTracking } from "@/lib/orders";
import { SHOP_INFO } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Track Your Order — Annal Embroidery",
  description:
    "Check live embroidery stitch status, advance payment percentage, and remaining balance at Annal Embroidery, Kallakurichi.",
};

async function TrackerWithParams({
  searchParams,
}: {
  searchParams: Promise<{ code?: string; last4?: string }>;
}) {
  const params = await searchParams;
  const code = (params.code ?? "").trim();
  const last4 = (params.last4 ?? "").replace(/\D/g, "").slice(-4);
  const initialOrder =
    code && last4.length === 4
      ? await lookupOrderForTracking(code, last4)
      : null;

  return (
    <OrderTracker
      initialCode={code}
      initialLast4={last4}
      initialOrder={initialOrder}
    />
  );
}

export default function TrackPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string; last4?: string }>;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-white pb-20 md:pb-0">
      <Navbar />
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="mx-auto max-w-3xl px-4 py-16 text-center text-sm text-[var(--muted)]">
              Loading order tracker...
            </div>
          }
        >
          <TrackerWithParams searchParams={searchParams} />
        </Suspense>
      </main>

      <footer className="border-t border-[var(--hairline)] bg-[var(--surface)] py-10">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-8">
          <div>
            <p className="text-lg font-semibold tracking-[-0.03em] text-[var(--ink)]">
              {SHOP_INFO.name}
            </p>
            <p className="mt-1 text-xs text-[var(--muted)]">
              {SHOP_INFO.city}, {SHOP_INFO.state} ·{" "}
              <span className="tabular-nums">+91 {SHOP_INFO.phoneDisplay}</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-[var(--muted)]">
            <Link href="/" className="hover:text-[var(--ink)]">
              Home
            </Link>
            <Link href="/#pricing" className="hover:text-[var(--ink)]">
              Prices
            </Link>
            <Link href="/#quote" className="hover:text-[var(--ink)]">
              Request Quote
            </Link>
          </div>
        </div>
      </footer>

      <MobileActionBar />
    </div>
  );
}
