"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import type { PricingItem } from "@/db/schema";
import { formatInr } from "@/lib/whatsapp";

const INITIAL_LIMIT = 4;

export function PricingList({ items }: { items: PricingItem[] }) {
  const { t } = useLanguage();
  const listRef = useRef<HTMLDivElement>(null);

  const categories = useMemo(() => {
    const seen = new Set<string>();
    for (const item of items) {
      seen.add(item.category);
    }
    return ["All", ...Array.from(seen)];
  }, [items]);

  const [activeCategory, setActiveCategory] = useState("All");
  const [showAll, setShowAll] = useState(false);

  const filteredItems = useMemo(() => {
    if (activeCategory === "All") return items;
    return items.filter((item) => item.category === activeCategory);
  }, [activeCategory, items]);

  const visibleItems = showAll
    ? filteredItems
    : filteredItems.slice(0, INITIAL_LIMIT);
  const remainingCount = Math.max(0, filteredItems.length - INITIAL_LIMIT);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
    return () => cancelAnimationFrame(id);
  }, [activeCategory, showAll]);

  function handleSelectCategory(category: string) {
    setActiveCategory(category);
    setShowAll(false);
  }

  function handleLoadMore() {
    setShowAll(true);
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (reduced) return;

    requestAnimationFrame(() => {
      const container = listRef.current;
      if (!container) return;
      const rows = Array.from(
        container.querySelectorAll<HTMLElement>('[data-gsap="price-row"]')
      ).slice(INITIAL_LIMIT);

      if (rows.length > 0) {
        gsap.fromTo(
          rows,
          { y: 18, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            stagger: 0.06,
            duration: 0.5,
            ease: "power2.out",
          }
        );
      }
    });
  }

  return (
    <section
      id="pricing"
      className="border-t border-[var(--hairline)] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-5xl px-4 sm:px-8">
        <div
          data-gsap="pricing-head"
          className="mx-auto max-w-2xl text-center"
        >
          <h2 className="display-tight text-3xl font-semibold text-[var(--ink)] sm:text-5xl">
            {t.pricing.heading}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[var(--muted)] sm:text-base">
            {t.pricing.sub}
          </p>
        </div>

        {items.length === 0 ? (
          <div className="mt-10 rounded-2xl bg-[var(--surface)] p-8 text-center text-sm text-[var(--muted)]">
            {t.pricing.empty}
          </div>
        ) : (
          <>
            <div
              data-gsap="pricing-tabs"
              role="tablist"
              aria-label="Filter prices by garment type"
              className="mt-9 flex flex-wrap items-center justify-center gap-2"
            >
              {categories.map((category) => {
                const selected = activeCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => handleSelectCategory(category)}
                    className={`min-h-9 rounded-full px-4 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
                      selected
                        ? "bg-[var(--accent)] text-white"
                        : "bg-[var(--surface)] text-[var(--muted)] hover:bg-[var(--surface-strong)] hover:text-[var(--ink)]"
                    }`}
                  >
                    {category === "All" ? t.pricing.all : category}
                  </button>
                );
              })}
            </div>

            <div
              ref={listRef}
              data-gsap="price-list"
              className="mt-10 divide-y divide-[var(--hairline)] border-t border-b border-[var(--hairline)]"
            >
              {visibleItems.map((item) => (
                <div
                  key={item.id}
                  data-gsap="price-row"
                  className="flex flex-col justify-between gap-3 py-5 sm:flex-row sm:items-center sm:gap-6"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      {activeCategory === "All" ? (
                        <span className="rounded-full bg-[#b5a4c8]/30 px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent-hover)]">
                          {item.category}
                        </span>
                      ) : null}
                      <h3 className="text-base font-semibold tracking-[-0.02em] text-[var(--ink)]">
                        {item.workName}
                      </h3>
                    </div>
                    {item.notes ? (
                      <p className="mt-1 text-sm text-[var(--muted)]">
                        {item.notes}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex shrink-0 items-center justify-between gap-6 sm:justify-end">
                    <div className="sm:text-right">
                      <p className="tabular-nums text-lg font-semibold tracking-[-0.025em] text-[var(--ink)]">
                        {t.hero.from} {formatInr(item.startingPrice)}
                      </p>
                      <p className="text-xs text-[var(--muted)]">
                        {item.priceUnit}
                      </p>
                    </div>

                    <a
                      href="#quote"
                      className="inline-flex min-h-9 items-center gap-1 rounded-full border border-[#b5a4c8]/60 px-3.5 py-1.5 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--surface)]"
                    >
                      {t.pricing.quoteBtn}
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              ))}
            </div>

            {remainingCount > 0 && !showAll ? (
              <div className="mt-8 flex justify-center">
                <button
                  type="button"
                  onClick={handleLoadMore}
                  className="inline-flex min-h-10 items-center justify-center rounded-full border border-[#b5a4c8]/60 bg-[var(--surface)] px-6 py-2.5 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--surface-strong)] sm:text-sm"
                >
                  {t.pricing.loadMore} ({remainingCount})
                </button>
              </div>
            ) : null}
          </>
        )}
      </div>
    </section>
  );
}
