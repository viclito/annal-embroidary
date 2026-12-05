"use client";

import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { buildWhatsAppUrl, SHOP_INFO } from "@/lib/whatsapp";

export function MobileActionBar() {
  const { t } = useLanguage();
  const whatsappUrl = buildWhatsAppUrl(
    `Hello ${SHOP_INFO.name}, I would like to enquire about embroidery work.`
  );

  return (
    <nav
      aria-label="Quick actions"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--hairline)] bg-white/95 px-4 py-2.5 backdrop-blur-md md:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-2 gap-2.5">
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#b5a4c8]/50 bg-[var(--surface)] px-4 text-sm font-medium text-[var(--ink)]"
        >
          <MessageCircle className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
          {t.mobileBar.whatsapp}
        </a>
        <Link
          href="/#quote"
          className="inline-flex min-h-11 items-center justify-center rounded-full bg-[var(--accent)] px-4 text-sm font-medium text-white"
        >
          {t.mobileBar.quote}
        </Link>
      </div>
    </nav>
  );
}
