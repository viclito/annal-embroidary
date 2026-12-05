"use client";

import { Star } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import type { Review } from "@/db/schema";

export function ReviewsSection({ reviews }: { reviews: Review[] }) {
  const { t } = useLanguage();

  if (reviews.length === 0) return null;

  return (
    <section className="border-t border-[var(--hairline)] bg-white py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="display-tight text-3xl font-semibold text-[var(--ink)] sm:text-4xl">
            {t.reviews.heading}
          </h2>
          <p className="mt-2.5 text-sm text-[var(--muted)] sm:text-base">
            {t.reviews.sub}
          </p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {reviews.map((rev) => (
            <article
              key={rev.id}
              className="flex h-full flex-col justify-between rounded-2xl border border-[#b5a4c8]/30 bg-[var(--surface)] p-6"
            >
              <div>
                <div
                  className="flex items-center gap-1 text-[var(--accent)]"
                  aria-label={`${rev.rating} out of 5 stars`}
                >
                  {Array.from({ length: rev.rating }).map((_, idx) => (
                    <Star
                      key={idx}
                      className="h-3.5 w-3.5 fill-current"
                      aria-hidden="true"
                    />
                  ))}
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[var(--ink)]">
                  &ldquo;{rev.comment}&rdquo;
                </p>
              </div>

              <div className="mt-5 flex items-center gap-3 border-t border-[#b5a4c8]/25 pt-4">
                {rev.photoUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={rev.photoUrl}
                    alt={rev.garmentType}
                    className="h-10 w-10 shrink-0 rounded-xl object-cover"
                  />
                ) : null}
                <div>
                  <p className="text-sm font-semibold text-[var(--ink)]">
                    {rev.customerName}
                  </p>
                  <p className="text-xs text-[var(--muted)]">
                    {rev.garmentType}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
