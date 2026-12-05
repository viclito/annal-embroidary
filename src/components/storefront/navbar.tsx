"use client";

import Link from "next/link";
import { useLanguage } from "@/components/language-provider";
import { SHOP_INFO } from "@/lib/whatsapp";

export function Navbar() {
  const { lang, setLang, t } = useLanguage();

  return (
    <header
      data-gsap="navbar"
      className="sticky top-0 z-40 border-b border-[var(--hairline)] bg-white/95 backdrop-blur-md transition-shadow duration-300"
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-8">
        <Link
          href="/"
          className="flex items-center gap-2 whitespace-nowrap text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)]"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-5 w-5 shrink-0 text-[var(--accent)]"
            fill="currentColor"
          >
            <path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z" />
          </svg>
          <span className="text-base font-semibold tracking-[-0.03em] sm:text-lg">
            {SHOP_INFO.name}
          </span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-6 text-sm font-medium text-[var(--muted)] md:flex"
        >
          <Link href="/#pricing" className="transition-colors hover:text-[var(--ink)]">
            {t.nav.prices}
          </Link>
          <Link href="/track" className="transition-colors hover:text-[var(--ink)]">
            {t.nav.track}
          </Link>
          <Link href="/#process" className="transition-colors hover:text-[var(--ink)]">
            {t.nav.process}
          </Link>
          <Link href="/#visit" className="transition-colors hover:text-[var(--ink)]">
            {t.nav.visit}
          </Link>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          {/* Compact EN / தமிழ் Toggle */}
          <div
            role="group"
            aria-label="Language switcher"
            className="inline-flex items-center rounded-full border border-[#b5a4c8]/50 bg-[var(--surface)] p-0.5 text-[11px] font-semibold"
          >
            <button
              type="button"
              onClick={() => setLang("en")}
              aria-pressed={lang === "en"}
              className={`rounded-full px-2 py-1 transition-colors ${
                lang === "en"
                  ? "bg-[var(--accent)] text-white"
                  : "text-[var(--muted)] hover:text-[var(--ink)]"
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang("ta")}
              aria-pressed={lang === "ta"}
              className={`rounded-full px-2 py-1 transition-colors ${
                lang === "ta"
                  ? "bg-[var(--accent)] text-white"
                  : "text-[var(--muted)] hover:text-[var(--ink)]"
              }`}
            >
              தமிழ்
            </button>
          </div>

          <Link
            href="/track"
            className="text-xs font-medium text-[var(--accent)] transition-colors hover:text-[var(--ink)] md:hidden"
          >
            {t.nav.trackShort}
          </Link>

          <Link
            href="/admin"
            className="hidden text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--ink)] lg:inline-block"
          >
            {t.nav.admin}
          </Link>

          <Link
            href="/#quote"
            className="hidden min-h-9 items-center justify-center whitespace-nowrap rounded-full bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[var(--accent-hover)] active:scale-[0.98] sm:inline-flex sm:min-h-10 sm:px-5 sm:text-sm"
          >
            {t.nav.quote}
          </Link>
        </div>
      </div>
    </header>
  );
}
