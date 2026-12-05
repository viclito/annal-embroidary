"use client";

import { useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { useAdminModals } from "@/components/admin/admin-shell";
import type { Inquiry } from "@/db/schema";
import { SHOP_INFO } from "@/lib/whatsapp";

export function QuotesManager({
  inquiries,
  canOrders,
}: {
  inquiries: Inquiry[];
  canOrders: boolean;
}) {
  const searchParams = useSearchParams();
  const { openNewOrderModal } = useAdminModals();
  const q = (searchParams.get("q") ?? "").trim().toLowerCase();

  const filteredInquiries = useMemo(() => {
    if (!q) return inquiries;
    return inquiries.filter(
      (inq) =>
        inq.customerName.toLowerCase().includes(q) ||
        inq.phone.toLowerCase().includes(q) ||
        inq.email.toLowerCase().includes(q) ||
        inq.workType.toLowerCase().includes(q)
    );
  }, [inquiries, q]);

  return (
    <section className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-5 sm:p-6">
      <h1 className="text-lg font-semibold tracking-[-0.025em] text-[#191421]">
        Customer Quote Requests ({filteredInquiries.length})
      </h1>
      <p className="mt-0.5 text-xs text-[#645975]">
        Convert confirmed requests directly into tracked orders.
      </p>

      {filteredInquiries.length === 0 ? (
        <div className="mt-5 rounded-xl bg-[#F4F1F8] p-8 text-center text-sm text-[#645975]">
          No quote requests yet. Submissions from the landing page appear here
          automatically.
        </div>
      ) : (
        <div className="mt-5 divide-y divide-[#b5a4c8]/25">
          {filteredInquiries.map((inq) => {
            const digits = inq.phone.replace(/\D/g, "");
            const waTarget = digits.length === 10 ? `91${digits}` : digits;
            const waHref = `https://wa.me/${waTarget}?text=${encodeURIComponent(
              `Hello ${inq.customerName}, thank you for contacting ${SHOP_INFO.name} regarding ${inq.workType}.`
            )}`;

            return (
              <div
                key={inq.id}
                className="flex flex-col justify-between gap-4 py-4 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-3.5">
                  {inq.referenceImageUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={inq.referenceImageUrl}
                      alt={`Reference from ${inq.customerName}`}
                      className="h-14 w-14 shrink-0 rounded-xl border border-[#b5a4c8]/40 object-cover"
                    />
                  ) : null}

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-[#191421]">
                        {inq.customerName}{" "}
                        <span className="tabular-nums font-normal text-[#645975]">
                          · {inq.phone}
                        </span>
                      </p>
                      {inq.status === "converted" ? (
                        <span className="rounded-full bg-[#b5a4c8]/30 px-2 py-0.5 text-[10px] font-semibold text-[#462F5E]">
                          Order Created
                        </span>
                      ) : null}
                    </div>

                    {inq.email ? (
                      <p className="text-[11px] text-[#645975]">{inq.email}</p>
                    ) : null}

                    <p className="mt-0.5 text-xs font-medium text-[#583E74]">
                      {inq.workType}
                      {inq.neededBy ? ` · Needed by: ${inq.neededBy}` : ""}
                    </p>
                    {inq.notes ? (
                      <p className="mt-1 text-xs text-[#645975]">{inq.notes}</p>
                    ) : null}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {inq.status !== "converted" && canOrders ? (
                    <button
                      type="button"
                      onClick={() =>
                        openNewOrderModal({
                          inquiryId: inq.id,
                          customerName: inq.customerName,
                          phone: inq.phone,
                          customerEmail: inq.email,
                          workType: inq.workType,
                          dueDate: inq.neededBy,
                          designNotes: inq.notes,
                          referenceImageUrl: inq.referenceImageUrl,
                        })
                      }
                      className="inline-flex min-h-9 items-center gap-1 rounded-xl bg-[#583E74] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#462F5E]"
                    >
                      Convert to Order
                    </button>
                  ) : null}

                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[#b5a4c8]/45 px-3.5 py-1.5 text-xs font-medium text-[#191421] hover:border-[#583E74]"
                  >
                    <MessageCircle
                      className="h-3.5 w-3.5 text-[#583E74]"
                      aria-hidden="true"
                    />
                    Reply
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
