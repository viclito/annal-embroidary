import Image from "next/image";
import Link from "next/link";
import { SmoothScrollAndAnimations } from "@/components/smooth-scroll";
import { Hero } from "@/components/storefront/hero";
import { MobileActionBar } from "@/components/storefront/mobile-bar";
import { Navbar } from "@/components/storefront/navbar";
import { PricingList } from "@/components/storefront/pricing-list";
import { ProcessBand } from "@/components/storefront/process-visit";
import { QuoteAndVisitSection } from "@/components/storefront/quote-form";
import { ReviewsSection } from "@/components/storefront/reviews-section";
import {
  getPublicDesigns,
  getPublicGalleryItems,
  getPublicReviews,
} from "@/lib/orders";
import { getPublicPricingItems } from "@/lib/pricing";
import { SHOP_INFO } from "@/lib/whatsapp";

export default async function HomePage() {
  const [pricingItems, galleryItems, reviews, designs] = await Promise.all([
    getPublicPricingItems(),
    getPublicGalleryItems(),
    getPublicReviews(),
    getPublicDesigns(),
  ]);

  const workOptions = pricingItems.map(
    (item) => `${item.category} — ${item.workName}`
  );
  const featuredBridalPrice = pricingItems.find((item) =>
    item.category.toLowerCase().includes("bridal")
  )?.startingPrice;

  return (
    <SmoothScrollAndAnimations>
      <div className="flex min-h-screen flex-col bg-white pb-20 md:pb-0">
        <Navbar />
        <main className="flex-1">
          <Hero featuredPrice={featuredBridalPrice} />

          {galleryItems.length > 0 ? (
            <section className="border-t border-[var(--hairline)] py-16 sm:py-20">
              <div className="mx-auto max-w-6xl px-4 sm:px-8">
                <div className="mx-auto max-w-2xl text-center">
                  <h2 className="display-tight text-3xl font-semibold text-[var(--ink)] sm:text-4xl">
                    Recent From Our Frame
                  </h2>
                  <p className="mt-2.5 text-sm text-[var(--muted)]">
                    Real embroidery finishes uploaded from our shop.
                  </p>
                </div>

                <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {galleryItems.map((item) => (
                    <figure
                      key={item.id}
                      className="overflow-hidden rounded-2xl border border-[#b5a4c8]/30 bg-[var(--surface)]"
                    >
                      <Image
                        src={item.imageUrl}
                        alt={item.title}
                        width={800}
                        height={600}
                        className="aspect-[4/3] w-full object-cover"
                      />
                      <figcaption className="flex items-center justify-between gap-2 bg-white px-4 py-3">
                        <span className="text-sm font-semibold text-[var(--ink)]">
                          {item.title}
                        </span>
                        <span className="rounded-full bg-[var(--surface)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent)]">
                          {item.category}
                        </span>
                      </figcaption>
                    </figure>
                  ))}
                </div>
              </div>
            </section>
          ) : null}

          <PricingList items={pricingItems} />
          <ProcessBand />
          <ReviewsSection reviews={reviews} />
          <QuoteAndVisitSection workOptions={workOptions} designs={designs} />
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
              <a href="#pricing" className="hover:text-[var(--ink)]">
                Prices
              </a>
              <Link href="/track" className="hover:text-[var(--ink)]">
                Track Order
              </Link>
              <a href="#quote" className="hover:text-[var(--ink)]">
                Request Quote
              </a>
              <Link href="/admin" className="hover:text-[var(--ink)]">
                Shop Admin
              </Link>
            </div>
          </div>
        </footer>

        <MobileActionBar />
      </div>
    </SmoothScrollAndAnimations>
  );
}
