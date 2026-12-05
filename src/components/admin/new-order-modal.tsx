"use client";

import { useMemo, useState, useTransition } from "react";
import { History, X } from "lucide-react";
import { createOrderAction } from "@/actions/orders";
import { ImageUploadField } from "@/components/image-upload-field";
import type { DesignItem } from "@/db/schema";
import type { CustomerSummary } from "@/lib/customers";
import { getPaymentSummary, toDateInputValue } from "@/lib/order-utils";
import { formatInr } from "@/lib/whatsapp";

export interface OrderPrefill {
  inquiryId?: number;
  customerName?: string;
  phone?: string;
  customerEmail?: string;
  workType?: string;
  dueDate?: string;
  designNotes?: string;
  referenceImageUrl?: string;
}

function normalizePhoneClient(val: string): string {
  const digits = val.replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

export function NewOrderModal({
  nextOrderCode,
  workOptions,
  designs,
  customers = [],
  prefill,
  onClose,
}: {
  nextOrderCode: string;
  workOptions: string[];
  designs: DesignItem[];
  customers?: CustomerSummary[];
  prefill?: OrderPrefill | null;
  onClose: () => void;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [nameVal, setNameVal] = useState(prefill?.customerName ?? "");
  const [phoneVal, setPhoneVal] = useState(prefill?.phone ?? "");
  const [emailVal, setEmailVal] = useState(prefill?.customerEmail ?? "");
  const [totalVal, setTotalVal] = useState("1500");
  const [advanceVal, setAdvanceVal] = useState("500");
  const [notesVal, setNotesVal] = useState(prefill?.designNotes ?? "");
  const [photoVal, setPhotoVal] = useState(prefill?.referenceImageUrl ?? "");
  const [photoResetKey, setPhotoResetKey] = useState(0);

  const preview = getPaymentSummary(
    Number(totalVal) || 0,
    Number(advanceVal) || 0
  );

  const matchedCustomer = useMemo(() => {
    const norm = normalizePhoneClient(phoneVal);
    if (norm.length < 8) return null;
    return customers.find((c) => c.phoneNormalized === norm) ?? null;
  }, [customers, phoneVal]);

  const phoneSuggestions = useMemo(() => {
    const q = phoneVal.trim().toLowerCase();
    const nq = nameVal.trim().toLowerCase();
    if (matchedCustomer || (q.length < 3 && nq.length < 2)) return [];
    return customers
      .filter(
        (c) =>
          (q.length >= 3 && c.phoneNormalized.includes(q.replace(/\D/g, ""))) ||
          (nq.length >= 2 && c.name.toLowerCase().includes(nq))
      )
      .slice(0, 4);
  }, [customers, matchedCustomer, nameVal, phoneVal]);

  function applySavedCustomer(c: CustomerSummary) {
    setNameVal(c.name);
    setPhoneVal(c.phone);
    if (c.email) setEmailVal(c.email);
  }

  const dropdownWorkOptions = (() => {
    const list = [...workOptions];
    if (prefill?.workType && !list.includes(prefill.workType)) {
      list.unshift(prefill.workType);
    }
    if (!list.includes("Other Custom Embroidery")) {
      list.push("Other Custom Embroidery");
    }
    return list;
  })();

  function handleSelectDesign(e: React.ChangeEvent<HTMLSelectElement>) {
    const code = e.target.value;
    if (!code) return;
    const found = designs.find((d) => d.designCode === code);
    if (!found) return;
    const tag = `[${found.designCode}] ${found.title}`;
    const composed = found.threadNotes
      ? `${tag} — ${found.threadNotes}`
      : tag;
    setNotesVal((prev) =>
      prev.trim() && !prev.startsWith(`[${found.designCode}]`)
        ? `${composed} | ${prev.trim()}`
        : composed
    );
    if (found.imageUrl && !photoVal) {
      setPhotoVal(found.imageUrl);
      setPhotoResetKey((k) => k + 1);
    }
  }

  function handleSubmit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const res = await createOrderAction(formData);
      if (res.ok) {
        onClose();
      } else {
        setError(res.error ?? "Failed to create order");
      }
    });
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-order-title"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#191421]/35 p-4 backdrop-blur-xs"
    >
      <div className="my-auto w-full max-w-xl rounded-2xl border border-[#b5a4c8]/40 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h2
            id="new-order-title"
            className="text-lg font-semibold tracking-[-0.025em] text-[#191421]"
          >
            Log New Embroidery Order
          </h2>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#645975] hover:bg-[#F4F1F8]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form action={handleSubmit} className="mt-5 space-y-4">
          {prefill?.inquiryId ? (
            <input type="hidden" name="inquiryId" value={prefill.inquiryId} />
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
                Order ID / Bill No.
              </label>
              <input
                name="orderCode"
                required
                defaultValue={nextOrderCode}
                placeholder="ANN-1001 or Bill #"
                className="tabular-nums mt-1 w-full rounded-xl border border-[#b5a4c8]/40 bg-[#F4F1F8] px-3 py-2.5 text-sm font-semibold uppercase text-[#191421] focus:border-[#583E74] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
                Phone / WhatsApp
              </label>
              <input
                name="phone"
                type="tel"
                required
                value={phoneVal}
                onChange={(e) => setPhoneVal(e.target.value)}
                placeholder="10-digit mobile"
                className="tabular-nums mt-1 w-full rounded-xl border border-[#b5a4c8]/40 bg-[#F4F1F8] px-3 py-2.5 text-sm text-[#191421] focus:border-[#583E74] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {matchedCustomer ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#583E74]/30 bg-[#F4F1F8] px-3.5 py-2.5 text-xs">
              <div className="flex items-center gap-2 text-[#191421]">
                <History className="h-4 w-4 text-[#583E74]" aria-hidden="true" />
                <span>
                  <strong>Returning Customer:</strong> {matchedCustomer.name} ·{" "}
                  <strong>{matchedCustomer.orderCount}</strong> previous order
                  {matchedCustomer.orderCount === 1 ? "" : "s"}
                  {matchedCustomer.outstandingDebt > 0 ? (
                    <span className="ml-1.5 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-700">
                      Past Debt {formatInr(matchedCustomer.outstandingDebt)}
                    </span>
                  ) : null}
                </span>
              </div>
              <button
                type="button"
                onClick={() => applySavedCustomer(matchedCustomer)}
                className="rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-[#583E74] shadow-2xs hover:bg-[#E8E1F0]"
              >
                Autofill Details
              </button>
            </div>
          ) : phoneSuggestions.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-[#FAF8FC] px-3 py-2 text-xs text-[#645975]">
              <span>Saved customers:</span>
              {phoneSuggestions.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => applySavedCustomer(c)}
                  className="rounded-full border border-[#b5a4c8]/45 bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#191421] hover:border-[#583E74]"
                >
                  {c.name} ({c.phone}) · {c.orderCount}
                </button>
              ))}
            </div>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
                Customer Name
              </label>
              <input
                name="customerName"
                required
                value={nameVal}
                onChange={(e) => setNameVal(e.target.value)}
                placeholder="e.g. Kavitha"
                className="mt-1 w-full rounded-xl border border-[#b5a4c8]/40 bg-[#F4F1F8] px-3 py-2.5 text-sm text-[#191421] focus:border-[#583E74] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
                Customer Email (Optional · Auto Notices)
              </label>
              <input
                name="customerEmail"
                type="email"
                value={emailVal}
                onChange={(e) => setEmailVal(e.target.value)}
                placeholder="name@gmail.com"
                className="mt-1 w-full rounded-xl border border-[#b5a4c8]/40 bg-[#F4F1F8] px-3 py-2.5 text-sm text-[#191421] focus:border-[#583E74] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="new-order-work-type"
                className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#645975]"
              >
                Work Type
              </label>
              <select
                id="new-order-work-type"
                name="workType"
                required
                defaultValue={
                  prefill?.workType ??
                  dropdownWorkOptions[0] ??
                  "Other Custom Embroidery"
                }
                className="mt-1 w-full rounded-xl border border-[#b5a4c8]/40 bg-[#F4F1F8] px-3 py-2.5 text-sm text-[#191421] focus:border-[#583E74] focus:bg-white focus:outline-none"
              >
                {dropdownWorkOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="new-order-due-date"
                className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#645975]"
              >
                Due Date
              </label>
              <input
                id="new-order-due-date"
                name="dueDate"
                type="date"
                defaultValue={toDateInputValue(prefill?.dueDate ?? "")}
                className="tabular-nums mt-1 w-full rounded-xl border border-[#b5a4c8]/40 bg-[#F4F1F8] px-3 py-2.5 text-sm text-[#191421] focus:border-[#583E74] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-3 rounded-2xl bg-[#F4F1F8] p-3.5 sm:grid-cols-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
                Total Amount (₹)
              </label>
              <input
                name="totalAmount"
                type="number"
                min={0}
                required
                value={totalVal}
                onChange={(e) => setTotalVal(e.target.value)}
                className="tabular-nums mt-1 w-full rounded-xl border border-[#b5a4c8]/40 bg-white px-3 py-2 text-sm font-semibold text-[#191421] focus:border-[#583E74] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
                Advance Paid (₹)
              </label>
              <input
                name="advanceAmount"
                type="number"
                min={0}
                required
                value={advanceVal}
                onChange={(e) => setAdvanceVal(e.target.value)}
                className="tabular-nums mt-1 w-full rounded-xl border border-[#b5a4c8]/40 bg-white px-3 py-2 text-sm font-semibold text-[#583E74] focus:border-[#583E74] focus:outline-none"
              />
            </div>

            <div className="flex flex-col justify-center">
              <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
                Preview ({preview.advancePercent}% Paid)
              </p>
              <p className="tabular-nums mt-1 text-sm font-semibold text-[#191421]">
                Balance: {formatInr(preview.balance)}
              </p>
            </div>
          </div>

          {designs.length > 0 ? (
            <div>
              <label
                htmlFor="new-order-design-code"
                className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#645975]"
              >
                Saved Design Code (Optional)
              </label>
              <select
                id="new-order-design-code"
                defaultValue=""
                onChange={handleSelectDesign}
                className="mt-1 w-full rounded-xl border border-[#b5a4c8]/40 bg-[#F4F1F8] px-3 py-2.5 text-sm text-[#191421] focus:border-[#583E74] focus:bg-white focus:outline-none"
              >
                <option value="">Select a saved pattern to autofill notes...</option>
                {designs.map((d) => (
                  <option key={d.id} value={d.designCode}>
                    {d.designCode} — {d.title}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <ImageUploadField
            key={photoResetKey}
            name="referenceImageUrl"
            folder="orders"
            label="Garment / Design Photo (Optional)"
            initialUrl={photoVal}
            onUrlChange={setPhotoVal}
          />

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
              Machine / Thread Notes (Optional)
            </label>
            <input
              name="designNotes"
              value={notesVal}
              onChange={(e) => setNotesVal(e.target.value)}
              placeholder=".dst file name, thread colour shades, frame notes"
              className="mt-1 w-full rounded-xl border border-[#b5a4c8]/40 bg-[#F4F1F8] px-3 py-2.5 text-sm text-[#191421] focus:border-[#583E74] focus:bg-white focus:outline-none"
            />
          </div>

          {error ? (
            <p className="text-xs font-medium text-red-600">{error}</p>
          ) : null}

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#b5a4c8]/40 px-4 py-2 text-sm font-medium text-[#645975] hover:text-[#191421]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="rounded-xl bg-[#583E74] px-5 py-2 text-sm font-medium text-white hover:bg-[#462F5E] disabled:opacity-60"
            >
              {isPending ? "Saving..." : "Create Order"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
