"use client";

import Link from "next/link";
import { ArrowLeft, Printer } from "lucide-react";

export function PrintToolbar() {
  return (
    <div className="mb-6 flex items-center justify-between gap-3 border-b border-black/10 pb-4 print:hidden">
      <Link
        href="/admin"
        className="inline-flex items-center gap-1.5 rounded-xl border border-black/15 bg-white px-3.5 py-2 text-xs font-medium text-[#191421] hover:border-[#583E74]"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Back to Admin
      </Link>

      <button
        type="button"
        onClick={() => window.print()}
        className="inline-flex items-center gap-1.5 rounded-xl bg-[#583E74] px-4 py-2 text-xs font-medium text-white hover:bg-[#462F5E]"
      >
        <Printer className="h-3.5 w-3.5" aria-hidden="true" />
        Print Bill &amp; Tag
      </button>
    </div>
  );
}
