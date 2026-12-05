"use client";

import Image from "next/image";
import { ArrowUpRight, Sparkles, Check } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { formatInr, SHOP_INFO } from "@/lib/whatsapp";

export function Hero({
  featuredPrice,
}: {
  featuredPrice?: number;
}) {
  const { t } = useLanguage();
  const blouseStart = formatInr(featuredPrice ?? 650);

  return (
    <section
      id="top"
      className="mx-auto w-full max-w-6xl px-4 pb-14 pt-12 sm:px-8 sm:pb-20 sm:pt-16"
    >
      <div className="mx-auto max-w-3xl text-center">
        <div data-gsap="hero-title">
          <h1 className="display-tight text-[clamp(2.15rem,5.2vw,4.25rem)] font-semibold text-[var(--ink)]">
            {t.hero.titleLine1}
            <br />
            {t.hero.titleLine2}
          </h1>
        </div>

        <div data-gsap="hero-sub">
          <p className="mx-auto mt-5 max-w-xl text-[15px] leading-relaxed text-[var(--muted)] sm:text-base">
            {t.hero.sub}
          </p>
        </div>

        <div data-gsap="hero-cta">
          <div className="mt-7 flex justify-center">
            <a
              href="#quote"
              className="inline-flex min-h-11 items-center justify-center rounded-full bg-[var(--accent)] px-7 py-3 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[var(--accent-hover)] active:scale-[0.98]"
            >
              {t.hero.cta}
            </a>
          </div>
        </div>
      </div>

      {/* Layered Visual Showcase Collage with GSAP ScrollTrigger Parallax */}
      <div data-gsap="hero-collage" className="relative mx-auto mt-12 max-w-4xl">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-6 bottom-0 rounded-full bg-[#b5a4c8]/30 blur-2xl"
        />

        <div className="relative flex flex-col items-center justify-center gap-5 md:block md:min-h-[430px]">
          <div
            data-gsap="hero-float"
            data-gsap-parallax="up-slow"
            className="hidden items-center gap-3 rounded-2xl border border-[#b5a4c8]/35 bg-white p-3 shadow-[0_12px_32px_rgba(88,62,116,0.08)] md:absolute md:left-4 md:top-4 md:flex"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#b5a4c8]/35 text-[var(--accent)]">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--surface-strong)] text-[var(--accent)]">
              <Check className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="pr-2">
              <p className="text-xs font-semibold tracking-tight text-[var(--ink)]">
                {SHOP_INFO.name}
              </p>
              <p className="text-[11px] text-[var(--muted)]">{SHOP_INFO.city}</p>
            </div>
          </div>

          <div
            data-gsap="hero-float"
            data-gsap-parallax="down-subtle"
            className="hidden w-60 rounded-2xl border border-[#b5a4c8]/35 bg-white p-3.5 shadow-[0_16px_40px_rgba(88,62,116,0.1)] md:absolute md:bottom-8 md:left-0 md:block"
          >
            <div className="flex items-center justify-between text-[11px] font-medium text-[var(--muted)]">
              <span>{t.hero.startingRate}</span>
              <span className="h-2 w-2 rounded-full bg-[var(--lavender)]" />
            </div>
            <div className="mt-2.5 flex items-center gap-3">
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-[var(--surface)]">
                <Image
                  src="/images/bridal-red-temple-sleeve.jpg"
                  alt="Crimson bridal silk blouse sleeve with gold temple and mirror embroidery"
                  width={112}
                  height={112}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-[var(--ink)]">
                  {t.hero.bridalLabel}
                </p>
                <p className="tabular-nums mt-0.5 text-xs font-medium text-[var(--muted)]">
                  {t.hero.from} {blouseStart}
                </p>
                <a
                  href="#pricing"
                  className="mt-1.5 inline-flex items-center rounded-full bg-[var(--accent)] px-2.5 py-1 text-[10px] font-medium text-white hover:bg-[var(--accent-hover)]"
                >
                  {t.hero.viewPrices}
                </a>
              </div>
            </div>
          </div>

          <div
            data-gsap="hero-frame"
            className="relative z-10 mx-auto w-full max-w-[290px] rounded-[28px] border-[6px] border-[#261A35] bg-white p-2 shadow-[0_24px_60px_-15px_rgba(88,62,116,0.25)] sm:max-w-[310px]"
          >
            <div className="relative overflow-hidden rounded-[20px] bg-[var(--surface)]">
              <Image
                src="/images/bridal-magenta-medallion.jpg"
                alt="Magenta silk bridal blouse sleeve with gold kundan medallion, pearl edging, and turquoise piping"
                width={640}
                height={960}
                priority
                sizes="(max-width: 640px) 290px, 310px"
                className="aspect-[4/5] w-full object-cover"
              />
              <div className="border-t border-[var(--hairline)] bg-white p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold tracking-tight text-[var(--ink)]">
                    {SHOP_INFO.machineName}
                  </span>
                  <span className="rounded-full bg-[#b5a4c8]/35 px-2 py-0.5 text-[10px] font-semibold text-[var(--accent)]">
                    12-Needle
                  </span>
                </div>
                <p className="mt-1 text-[11px] leading-snug text-[var(--muted)]">
                  {t.hero.machineNote}
                </p>
              </div>
            </div>
          </div>

          <div
            data-gsap="hero-float"
            data-gsap-parallax="up-fast"
            className="hidden rounded-2xl border border-[#b5a4c8]/45 bg-[#EAE3F2]/95 px-5 py-4 shadow-[0_12px_32px_rgba(88,62,116,0.1)] backdrop-blur-sm md:absolute md:right-6 md:top-6 md:block"
          >
            <p className="text-[11px] font-medium text-[var(--muted)]">
              {t.hero.frameCap}
            </p>
            <div className="mt-1 flex items-center gap-2">
              <span className="tabular-nums text-2xl font-semibold tracking-[-0.04em] text-[var(--ink)]">
                20×48″
              </span>
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-white text-[var(--accent)]">
                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
              </span>
            </div>
          </div>

          <div
            data-gsap="hero-float"
            data-gsap-parallax="up-slow"
            className="hidden w-60 rounded-2xl border border-[#b5a4c8]/35 bg-white p-3 shadow-[0_16px_40px_rgba(88,62,116,0.1)] md:absolute md:bottom-6 md:right-2 md:block"
          >
            <div className="overflow-hidden rounded-xl bg-[var(--surface)]">
              <Image
                src="/images/scalloped-gold-border.jpg"
                alt="Artisan finishing a continuous scalloped gold sequin and brocade border"
                width={320}
                height={200}
                className="aspect-[16/10] w-full object-cover"
              />
            </div>
            <div className="mt-2.5 flex items-center gap-2">
              <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-[10px] font-semibold text-white">
                ✓
              </span>
              <p className="text-[11px] leading-tight text-[var(--muted)]">
                <span className="font-semibold text-[var(--ink)]">
                  {t.hero.zeroJointsTitle}
                </span>{" "}
                {t.hero.zeroJointsSub}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div
        data-gsap="cap-strip"
        className="mx-auto mt-14 flex max-w-4xl flex-wrap items-center justify-center gap-x-8 gap-y-3 border-t border-[var(--hairline)] pt-8 text-sm font-semibold tracking-[-0.02em] text-[var(--accent)]/85 sm:gap-x-10"
      >
        {t.hero.capabilities.map((item) => (
          <span key={item} data-gsap="cap-item">
            {item}
          </span>
        ))}
      </div>

      <div
        data-gsap="stat-grid"
        className="mx-auto mt-8 grid max-w-4xl gap-4 sm:grid-cols-3"
      >
        {t.hero.highlights.map((stat) => (
          <div
            key={stat.label}
            data-gsap="stat-card"
            className="rounded-2xl border border-[#b5a4c8]/30 bg-[var(--surface)] px-6 py-7 text-center"
          >
            <p className="tabular-nums text-3xl font-semibold tracking-[-0.04em] text-[var(--ink)] sm:text-4xl">
              {stat.value}
            </p>
            <p className="mt-2 text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
              {stat.label}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
