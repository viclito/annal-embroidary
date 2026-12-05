"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, History, Plus, X } from "lucide-react";
import { updateCustomerAction } from "@/actions/customers";
import { useAdminModals } from "@/components/admin/admin-shell";
import type { Order } from "@/db/schema";
import type { CustomerSummary } from "@/lib/customers";
import {
  formatDisplayDate,
  getPaymentSummary,
  getStageMeta,
} from "@/lib/order-utils";
import { formatInr } from "@/lib/whatsapp";

export function CustomersManager({
  customers,
  orders,
}: {
  customers: CustomerSummary[];
  orders: Order[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { openNewOrderModal } = useAdminModals();
  const query = (searchParams.get("q") ?? "").trim().toLowerCase();

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [isPending, startTransition] = useTransition();
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (!query) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(query) ||
        c.phone.toLowerCase().includes(query) ||
        c.email.toLowerCase().includes(query)
    );
  }, [customers, query]);

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === selectedId) ?? null,
    [customers, selectedId]
  );

  const selectedOrders = useMemo(() => {
    if (!selectedCustomer) return [];
    return orders.filter(
      (o) =>
        o.customerId === selectedCustomer.id ||
        o.phone.replace(/\D/g, "").slice(-10) ===
          selectedCustomer.phoneNormalized
    );
  }, [orders, selectedCustomer]);

  function handleSaveCustomer(formData: FormData) {
    if (!selectedCustomer) return;
    setError(null);
    setSavedNotice(false);
    startTransition(async () => {
      const res = await updateCustomerAction(selectedCustomer.id, formData);
      if (res.ok) {
        setSavedNotice(true);
        router.refresh();
      } else {
        setError(res.error ?? "Failed to update customer");
      }
    });
  }

  return (
    <section className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-5 sm:p-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-lg font-semibold tracking-[-0.025em] text-[#191421]">
            Saved Customers ({filtered.length})
          </h1>
          <p className="text-xs text-[#645975]">
            Automatic customer ledger built from your shop orders. Click any row
            to see past orders or edit contact info.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openNewOrderModal(null)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#583E74] px-4 py-2 text-xs font-semibold text-white hover:bg-[#462F5E]"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          New Order
        </button>
      </div>

      {filtered.length === 0 ? (
        <p className="mt-5 rounded-xl bg-[#F4F1F8] p-8 text-center text-sm text-[#645975]">
          No matching customers found.
        </p>
      ) : (
        <div className="mt-5 overflow-x-auto rounded-xl border border-[#b5a4c8]/30">
          <table className="min-w-full divide-y divide-[#b5a4c8]/25 text-left text-xs">
            <thead className="bg-[#FAF8FC] text-[10px] font-semibold uppercase tracking-[0.08em] text-[#645975]">
              <tr>
                <th className="px-3.5 py-3">Customer</th>
                <th className="px-3.5 py-3">Phone &amp; Email</th>
                <th className="px-3.5 py-3 text-right">Orders</th>
                <th className="px-3.5 py-3 text-right">Total Billed</th>
                <th className="px-3.5 py-3 text-right">Outstanding Debt</th>
                <th className="px-3.5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#b5a4c8]/20 bg-white">
              {filtered.map((cust) => (
                <tr
                  key={cust.id}
                  onClick={() => {
                    setSelectedId(cust.id);
                    setSavedNotice(false);
                    setError(null);
                  }}
                  className="cursor-pointer transition-colors hover:bg-[#FAF8FC]"
                >
                  <td className="px-3.5 py-3">
                    <p className="font-semibold text-[#191421]">{cust.name}</p>
                    {cust.notes ? (
                      <p className="max-w-[200px] truncate text-[11px] text-[#645975]">
                        {cust.notes}
                      </p>
                    ) : null}
                  </td>
                  <td className="px-3.5 py-3">
                    <p className="tabular-nums font-medium text-[#191421]">
                      {cust.phone}
                    </p>
                    {cust.email ? (
                      <p className="text-[11px] text-[#645975]">{cust.email}</p>
                    ) : null}
                  </td>
                  <td className="px-3.5 py-3 text-right tabular-nums">
                    <span className="rounded-full bg-[#F4F1F8] px-2.5 py-0.5 font-semibold text-[#583E74]">
                      {cust.orderCount}
                    </span>
                  </td>
                  <td className="px-3.5 py-3 text-right tabular-nums font-semibold text-[#191421]">
                    {formatInr(cust.totalBilled)}
                  </td>
                  <td className="px-3.5 py-3 text-right tabular-nums">
                    {cust.outstandingDebt > 0 ? (
                      <span className="rounded-full bg-red-100 px-2.5 py-0.5 font-bold text-red-700">
                        {formatInr(cust.outstandingDebt)}
                      </span>
                    ) : (
                      <span className="font-semibold text-emerald-700">₹0</span>
                    )}
                  </td>
                  <td
                    className="px-3.5 py-3 text-right"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        openNewOrderModal({
                          customerName: cust.name,
                          phone: cust.phone,
                          customerEmail: cust.email,
                        })
                      }
                      className="rounded-lg border border-[#b5a4c8]/45 px-2.5 py-1 text-[11px] font-medium text-[#583E74] hover:border-[#583E74]"
                    >
                      + Repeat Order
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Slide-Over Customer Profile & Past Orders */}
      {selectedCustomer ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedCustomer.name}
          className="fixed inset-0 z-50 flex justify-end bg-[#191421]/40 backdrop-blur-xs"
          onClick={() => setSelectedId(null)}
        >
          <div
            className="h-full w-full max-w-xl overflow-y-auto bg-[#F4F1F8] p-5 shadow-2xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-[#583E74]" aria-hidden="true" />
                <h2 className="text-base font-semibold text-[#191421]">
                  {selectedCustomer.name} · History ({selectedOrders.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                aria-label="Close customer drawer"
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-white text-[#645975] shadow-2xs"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form
              key={selectedCustomer.id}
              action={handleSaveCustomer}
              className="space-y-3 rounded-2xl border border-[#b5a4c8]/30 bg-white p-4"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
                    Name
                  </label>
                  <input
                    name="name"
                    required
                    defaultValue={selectedCustomer.name}
                    className="mt-1 w-full rounded-xl border border-[#b5a4c8]/40 bg-[#F4F1F8] px-3 py-2 text-sm text-[#191421]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
                    Phone
                  </label>
                  <input
                    name="phone"
                    required
                    defaultValue={selectedCustomer.phone}
                    className="tabular-nums mt-1 w-full rounded-xl border border-[#b5a4c8]/40 bg-[#F4F1F8] px-3 py-2 text-sm text-[#191421]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
                  Email (for Order &amp; Debt Alerts)
                </label>
                <input
                  name="email"
                  type="email"
                  defaultValue={selectedCustomer.email}
                  placeholder="customer@gmail.com"
                  className="mt-1 w-full rounded-xl border border-[#b5a4c8]/40 bg-[#F4F1F8] px-3 py-2 text-sm text-[#191421]"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
                  Customer Notes (Blouse size / Preference)
                </label>
                <input
                  name="notes"
                  defaultValue={selectedCustomer.notes}
                  placeholder="Standard blouse size, thread shade preference..."
                  className="mt-1 w-full rounded-xl border border-[#b5a4c8]/40 bg-[#F4F1F8] px-3 py-2 text-sm text-[#191421]"
                />
              </div>

              {error ? (
                <p className="text-xs font-medium text-red-600">{error}</p>
              ) : null}
              {savedNotice ? (
                <p className="inline-flex items-center gap-1 text-xs font-medium text-[#583E74]">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Customer saved.
                </p>
              ) : null}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() =>
                    openNewOrderModal({
                      customerName: selectedCustomer.name,
                      phone: selectedCustomer.phone,
                      customerEmail: selectedCustomer.email,
                    })
                  }
                  className="rounded-xl border border-[#b5a4c8]/45 px-3.5 py-1.5 text-xs font-medium text-[#191421]"
                >
                  + New Order for Customer
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-xl bg-[#583E74] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#462F5E]"
                >
                  {isPending ? "Saving..." : "Save Profile"}
                </button>
              </div>
            </form>

            <div className="mt-4 space-y-2 rounded-2xl border border-[#b5a4c8]/30 bg-white p-4">
              <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#645975]">
                Previous Orders ({selectedOrders.length})
              </h3>
              {selectedOrders.length === 0 ? (
                <p className="py-4 text-center text-xs text-[#645975]">
                  No orders linked yet.
                </p>
              ) : (
                <div className="divide-y divide-[#b5a4c8]/20">
                  {selectedOrders.map((ord) => {
                    const p = getPaymentSummary(ord.totalAmount, ord.advanceAmount);
                    return (
                      <Link
                        key={ord.id}
                        href={`/admin/orders/${ord.id}`}
                        className="flex items-center justify-between gap-3 py-3 text-xs hover:bg-[#FAF8FC]"
                      >
                        <div>
                          <p className="font-semibold text-[#191421]">
                            <span className="tabular-nums text-[#583E74]">
                              #{ord.orderCode}
                            </span>{" "}
                            · {getStageMeta(ord.stage).label}
                          </p>
                          <p className="text-[#645975]">{ord.workType}</p>
                          {ord.dueDate ? (
                            <p className="tabular-nums text-[11px] text-[#8E73AC]">
                              Due {formatDisplayDate(ord.dueDate)}
                            </p>
                          ) : null}
                        </div>

                        <div className="text-right tabular-nums">
                          <p className="font-semibold text-[#191421]">
                            {formatInr(p.total)}
                          </p>
                          <p
                            className={
                              p.balance > 0
                                ? "font-bold text-red-700"
                                : "text-emerald-700"
                            }
                          >
                            {p.balance > 0 ? `Bal ${formatInr(p.balance)}` : "Paid"}
                          </p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
