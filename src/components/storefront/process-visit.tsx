"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ChevronDown } from "lucide-react";
import { useLanguage } from "@/components/language-provider";

const STEP_MEDIA = [
  {
    image: "/images/scalloped-gold-border.jpg",
    alt: "Artisan hands working on a scalloped gold and paisley brocade border",
  },
  {
    image: "/images/bridal-red-temple-sleeve.jpg",
    alt: "Crimson bridal silk sleeve finished with gold temple motifs and mirror work",
  },
  {
    image: "/images/black-gold-bead-motif.jpg",
    alt: "Close-up of clean gold, pearl, and sequin embroidery motifs on dark fabric",
  },
] as const;

export function ProcessBand() {
  const { t } = useLanguage();
  const [activeIndex, setActiveIndex] = useState(0);
  const imageWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = imageWrapRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    gsap.fromTo(
      el,
      { opacity: 0.45, scale: 1.025 },
      {
        opacity: 1,
        scale: 1,
        duration: 0.55,
        ease: "power2.out",
        clearProps: "transform,opacity",
      }
    );
  }, [activeIndex]);

  const currentStep = t.process.steps[activeIndex];
  const currentMedia = STEP_MEDIA[activeIndex];

  return (
    <section
      id="process"
      className="border-t border-[var(--hairline)] bg-white py-20 sm:py-28"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-8">
        <div data-gsap="process-head" className="max-w-2xl">
          <h2 className="display-tight text-3xl font-semibold text-[var(--ink)] sm:text-5xl">
            {t.process.heading}
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[var(--muted)] sm:text-lg">
            {t.process.sub}
          </p>
        </div>

        <div
          data-gsap="process-stage"
          className="mt-12 grid items-center gap-8 rounded-[32px] border border-[#b5a4c8]/30 bg-[var(--surface)] p-6 sm:p-10 lg:grid-cols-12 lg:gap-12 lg:p-12"
        >
          <div className="divide-y divide-[#b5a4c8]/35 lg:col-span-5">
            {t.process.steps.map((step, index) => {
              const isOpen = activeIndex === index;

              return (
                <div
                  key={step.number}
                  data-gsap="process-row"
                  className="py-5 first:pt-1 last:pb-1"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setActiveIndex(index)}
                    className="flex w-full items-center justify-between gap-4 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)]"
                  >
                    <span className="flex items-baseline gap-3.5">
                      <span
                        className={`tabular-nums text-xs font-semibold tracking-wider transition-colors ${
                          isOpen
                            ? "text-[var(--accent)]"
                            : "text-[var(--muted)]/70"
                        }`}
                      >
                        {step.number}
                      </span>
                      <span
                        className={`text-xl font-semibold tracking-[-0.025em] transition-colors sm:text-2xl ${
                          isOpen
                            ? "text-[var(--ink)]"
                            : "text-[var(--muted)] hover:text-[var(--ink)]"
                        }`}
                      >
                        {step.title}
                      </span>
                    </span>

                    <ChevronDown
                      aria-hidden="true"
                      className={`h-5 w-5 shrink-0 text-[var(--muted)] transition-transform duration-300 ${
                        isOpen ? "rotate-180 text-[var(--accent)]" : ""
                      }`}
                    />
                  </button>

                  <div
                    className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                      isOpen
                        ? "grid-rows-[1fr] opacity-100"
                        : "grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <p className="pt-3 pl-7 text-sm leading-relaxed text-[var(--muted)] sm:text-[15px]">
                        {step.body}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div data-gsap="process-visual" className="lg:col-span-7">
            <div className="overflow-hidden rounded-[24px] border border-[#b5a4c8]/30 bg-white shadow-[0_16px_40px_-16px_rgba(88,62,116,0.14)]">
              <div ref={imageWrapRef} className="overflow-hidden">
                <Image
                  key={currentMedia.image}
                  src={currentMedia.image}
                  alt={currentMedia.alt}
                  width={960}
                  height={720}
                  sizes="(max-width: 1024px) 100vw, 55vw"
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>
              <div className="flex items-center justify-between gap-4 border-t border-[var(--hairline)] px-5 py-3.5">
                <span className="text-xs font-medium text-[var(--ink)] sm:text-sm">
                  {currentStep.caption}
                </span>
                <span className="tabular-nums text-xs font-semibold text-[var(--accent)]">
                  {currentStep.number} / 03
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
