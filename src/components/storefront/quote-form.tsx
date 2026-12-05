"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, MessageCircle } from "lucide-react";
import {
  submitInquiryAction,
  type InquiryActionState,
} from "@/actions/inquiries";
import { ImageUploadField } from "@/components/image-upload-field";
import { useLanguage } from "@/components/language-provider";
import type { DesignItem } from "@/db/schema";
import { buildWhatsAppUrl, SHOP_INFO } from "@/lib/whatsapp";

const INITIAL_STATE: InquiryActionState = {};

export function QuoteAndVisitSection({
  workOptions,
  designs = [],
}: {
  workOptions: string[];
  designs?: DesignItem[];
}) {
  const { t } = useLanguage();
  const [notes, setNotes] = useState("");
  const [selectedDesignId, setSelectedDesignId] = useState("");
  const [state, formAction, isPending] = useActionState(
    submitInquiryAction,
    INITIAL_STATE
  );

  function handleDesignSelect(idStr: string) {
    setSelectedDesignId(idStr);
    const cleanedNotes = notes.replace(/^\[Design:[^\]]+\]\s*\n?/, "");
    if (!idStr) {
      setNotes(cleanedNotes);
      return;
    }
    const found = designs.find((d) => String(d.id) === idStr);
    if (!found) return;
    const prefix = `[Design: ${found.designCode} — ${found.title}]`;
    setNotes(cleanedNotes ? `${prefix}\n${cleanedNotes}` : prefix);
  }

  const submittedWhatsappUrl = state.submitted
    ? buildWhatsAppUrl(
        `Hello ${SHOP_INFO.name}, I submitted a quote request.\nName: ${state.submitted.customerName}\nPhone: ${state.submitted.phone}\nWork: ${state.submitted.workType}${
          state.submitted.neededBy
            ? `\nNeeded by: ${state.submitted.neededBy}`
            : ""
        }${state.submitted.notes ? `\nNotes: ${state.submitted.notes}` : ""}${
          state.submitted.referenceImageUrl
            ? `\nReference photo: ${state.submitted.referenceImageUrl}`
            : ""
        }`
      )
    : "";

  return (
    <section
      id="quote"
      className="border-t border-[var(--hairline)] bg-white py-20 sm:py-28"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-8">
        <div className="grid items-start gap-12 lg:grid-cols-12 lg:gap-16">
          <div data-gsap="quote-info" className="lg:col-span-5">
            <h2 className="display-tight text-3xl font-semibold text-[var(--ink)] sm:text-5xl">
              {t.quote.heading}
            </h2>
            <p className="mt-4 max-w-md text-base leading-relaxed text-[var(--muted)]">
              {t.quote.sub}
            </p>

            <div
              id="visit"
              className="mt-10 divide-y divide-[var(--hairline)] border-t border-b border-[var(--hairline)]"
            >
              <div className="flex items-baseline justify-between gap-4 py-4">
                <span className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
                  {t.quote.shopLabel}
                </span>
                <span className="text-right text-sm font-medium text-[var(--ink)]">
                  {SHOP_INFO.name}, {SHOP_INFO.city}
                </span>
              </div>

              <div className="flex items-baseline justify-between gap-4 py-4">
                <span className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
                  {t.quote.callLabel}
                </span>
                <a
                  href={`tel:+91${SHOP_INFO.phoneRaw}`}
                  className="tabular-nums text-sm font-medium text-[var(--ink)] underline decoration-[#b5a4c8] underline-offset-4 hover:decoration-[var(--accent)]"
                >
                  +91 {SHOP_INFO.phoneDisplay}
                </a>
              </div>

              <div className="flex items-baseline justify-between gap-4 py-4">
                <span className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
                  {t.quote.existingLabel}
                </span>
                <Link
                  href="/track"
                  className="inline-flex items-center gap-1 text-sm font-medium text-[var(--accent)] hover:opacity-80"
                >
                  {t.quote.trackLink}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>

          <div
            data-gsap="quote-form"
            className="rounded-[32px] border border-[#b5a4c8]/30 bg-[var(--surface)] p-6 sm:p-10 lg:col-span-7"
          >
            {state.ok && state.submitted ? (
              <div className="rounded-2xl bg-white p-7 sm:p-8">
                <div className="flex items-start gap-3.5">
                  <CheckCircle2
                    className="mt-0.5 h-6 w-6 shrink-0 text-[var(--accent)]"
                    aria-hidden="true"
                  />
                  <div>
                    <h3 className="text-2xl font-semibold tracking-[-0.03em] text-[var(--ink)]">
                      {t.quote.thanks} {state.submitted.customerName}.
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                      {t.quote.savedNote}{" "}
                      <span className="font-medium text-[var(--ink)]">
                        {state.submitted.workType}
                      </span>
                      . {t.quote.whatsappPrompt}
                    </p>
                    {state.submitted.referenceImageUrl ? (
                      <div className="mt-4">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={state.submitted.referenceImageUrl}
                          alt="Attached embroidery reference"
                          className="h-24 w-24 rounded-xl border border-[#b5a4c8]/40 object-cover"
                        />
                      </div>
                    ) : null}
                    <div className="mt-6">
                      <a
                        href={submittedWhatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)]"
                      >
                        <MessageCircle className="h-4 w-4" aria-hidden="true" />
                        {t.quote.continueWa}
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <form action={formAction} className="space-y-5" noValidate>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="customerName"
                      className="block text-xs font-medium text-[var(--ink)]"
                    >
                      {t.quote.nameLabel}
                    </label>
                    <input
                      id="customerName"
                      name="customerName"
                      type="text"
                      required
                      placeholder={t.quote.namePh}
                      className="mt-1.5 w-full rounded-2xl border border-[#b5a4c8]/40 bg-white px-4 py-3.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)]/55 focus:border-[var(--accent)] focus:outline-none"
                    />
                    {state.fieldErrors?.customerName ? (
                      <p className="mt-1.5 text-xs text-red-600">
                        {state.fieldErrors.customerName}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      htmlFor="phone"
                      className="block text-xs font-medium text-[var(--ink)]"
                    >
                      {t.quote.phoneLabel}
                    </label>
                    <input
                      id="phone"
                      name="phone"
                      type="tel"
                      required
                      placeholder={t.quote.phonePh}
                      className="tabular-nums mt-1.5 w-full rounded-2xl border border-[#b5a4c8]/40 bg-white px-4 py-3.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)]/55 focus:border-[var(--accent)] focus:outline-none"
                    />
                    {state.fieldErrors?.phone ? (
                      <p className="mt-1.5 text-xs text-red-600">
                        {state.fieldErrors.phone}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="email"
                    className="block text-xs font-medium text-[var(--ink)]"
                  >
                    {t.quote.emailLabel}
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    placeholder={t.quote.emailPh}
                    className="mt-1.5 w-full rounded-2xl border border-[#b5a4c8]/40 bg-white px-4 py-3.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)]/55 focus:border-[var(--accent)] focus:outline-none"
                  />
                  {state.fieldErrors?.email ? (
                    <p className="mt-1.5 text-xs text-red-600">
                      {state.fieldErrors.email}
                    </p>
                  ) : null}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="workType"
                      className="block text-xs font-medium text-[var(--ink)]"
                    >
                      {t.quote.workLabel}
                    </label>
                    <select
                      id="workType"
                      name="workType"
                      required
                      defaultValue={workOptions[0] ?? "Bridal Blouse Work"}
                      className="mt-1.5 w-full rounded-2xl border border-[#b5a4c8]/40 bg-white px-4 py-3.5 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                    >
                      {workOptions.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                      <option value="Other Custom Embroidery">
                        Other Custom Embroidery
                      </option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="neededBy"
                      className="block text-xs font-medium text-[var(--ink)]"
                    >
                      {t.quote.neededLabel}
                    </label>
                    <input
                      id="neededBy"
                      name="neededBy"
                      type="date"
                      className="tabular-nums mt-1.5 w-full rounded-2xl border border-[#b5a4c8]/40 bg-white px-4 py-3.5 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                    />
                  </div>
                </div>

                {designs.length > 0 ? (
                  <div>
                    <label
                      htmlFor="designReference"
                      className="block text-xs font-medium text-[var(--ink)]"
                    >
                      {t.quote.designLabel}
                    </label>
                    <select
                      id="designReference"
                      value={selectedDesignId}
                      onChange={(e) => handleDesignSelect(e.target.value)}
                      className="mt-1.5 w-full rounded-2xl border border-[#b5a4c8]/40 bg-white px-4 py-3.5 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                    >
                      <option value="">{t.quote.designNone}</option>
                      {designs.map((d) => (
                        <option key={d.id} value={String(d.id)}>
                          {d.designCode} — {d.title} ({d.category})
                        </option>
                      ))}
                    </select>
                  </div>
                ) : null}

                <ImageUploadField
                  name="referenceImageUrl"
                  folder="quotes"
                  label={t.quote.photoLabel}
                />

                <div>
                  <label
                    htmlFor="notes"
                    className="block text-xs font-medium text-[var(--ink)]"
                  >
                    {t.quote.notesLabel}
                  </label>
                  <textarea
                    id="notes"
                    name="notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={t.quote.notesPh}
                    className="mt-1.5 w-full rounded-2xl border border-[#b5a4c8]/40 bg-white px-4 py-3.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)]/55 focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>

                {state.error && !state.ok ? (
                  <p className="text-sm text-red-600">{state.error}</p>
                ) : null}

                <div className="flex flex-col items-start justify-between gap-4 pt-1 sm:flex-row sm:items-center">
                  <button
                    type="submit"
                    disabled={isPending}
                    className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-[var(--accent)] px-8 py-3 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60 sm:w-auto"
                  >
                    {isPending ? t.quote.submitting : t.quote.submit}
                  </button>
                  <p className="text-xs text-[var(--muted)]">
                    {t.quote.noAccount}
                  </p>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
