"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, Eye, EyeOff, Plus, Trash2 } from "lucide-react";
import {
  deletePricingItemAction,
  togglePricingItemAction,
  updatePricingItemAction,
} from "@/actions/pricing";
import { useAdminModals } from "@/components/admin/admin-shell";
import type { PricingItem } from "@/db/schema";

function PriceRowEditor({ item }: { item: PricingItem }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleSave(formData: FormData) {
    setError(null);
    setSavedNotice(false);
    startTransition(async () => {
      const res = await updatePricingItemAction(item.id, formData);
      if (res.ok) {
        setSavedNotice(true);
        router.refresh();
        setTimeout(() => setSavedNotice(false), 2000);
      } else {
        setError(res.error ?? "Failed to save");
      }
    });
  }

  function handleToggle() {
    setError(null);
    startTransition(async () => {
      const res = await togglePricingItemAction(item.id, !item.isActive);
      if (res.ok) {
        router.refresh();
      } else {
        setError(res.error ?? "Failed to update visibility");
      }
    });
  }

  function handleDelete() {
    if (!window.confirm(`Delete "${item.workName}"?`)) return;
    setError(null);
    startTransition(async () => {
      const res = await deletePricingItemAction(item.id);
      if (res.ok) {
        router.refresh();
      } else {
        setError(res.error ?? "Failed to delete");
      }
    });
  }

  return (
    <form
      action={handleSave}
      className={`rounded-2xl border p-4 transition-colors ${
        item.isActive
          ? "border-[#b5a4c8]/30 bg-[#FAF8FC]"
          : "border-dashed border-[#b5a4c8]/60 bg-[#F4F1F8] opacity-75"
      }`}
    >
      <div className="grid gap-3 sm:grid-cols-12 sm:items-end">
        <div className="sm:col-span-3">
          <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
            Category
          </label>
          <input
            name="category"
            defaultValue={item.category}
            required
            className="mt-1 w-full rounded-xl border border-[#b5a4c8]/35 bg-white px-3 py-2 text-sm text-[#191421] focus:border-[#583E74] focus:outline-none"
          />
        </div>

        <div className="sm:col-span-4">
          <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
            Work Name
          </label>
          <input
            name="workName"
            defaultValue={item.workName}
            required
            className="mt-1 w-full rounded-xl border border-[#b5a4c8]/35 bg-white px-3 py-2 text-sm font-medium text-[#191421] focus:border-[#583E74] focus:outline-none"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
            Price (₹)
          </label>
          <input
            name="startingPrice"
            type="number"
            min={50}
            step={10}
            defaultValue={item.startingPrice}
            required
            className="tabular-nums mt-1 w-full rounded-xl border border-[#b5a4c8]/35 bg-white px-3 py-2 text-sm font-semibold text-[#191421] focus:border-[#583E74] focus:outline-none"
          />
        </div>

        <div className="sm:col-span-3">
          <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
            Unit
          </label>
          <input
            name="priceUnit"
            defaultValue={item.priceUnit}
            required
            className="mt-1 w-full rounded-xl border border-[#b5a4c8]/35 bg-white px-3 py-2 text-sm text-[#191421] focus:border-[#583E74] focus:outline-none"
          />
        </div>

        <div className="sm:col-span-7">
          <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
            Short Note
          </label>
          <input
            name="notes"
            defaultValue={item.notes}
            placeholder="Optional 1-line detail"
            className="mt-1 w-full rounded-xl border border-[#b5a4c8]/35 bg-white px-3 py-2 text-sm text-[#191421] focus:border-[#583E74] focus:outline-none"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
            Order
          </label>
          <input
            name="sortOrder"
            type="number"
            min={0}
            defaultValue={item.sortOrder}
            className="tabular-nums mt-1 w-full rounded-xl border border-[#b5a4c8]/35 bg-white px-3 py-2 text-sm text-[#191421] focus:border-[#583E74] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:col-span-3 sm:justify-end">
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-[#583E74] px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#462F5E] disabled:opacity-60"
          >
            {savedNotice ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Saved
              </>
            ) : (
              "Save"
            )}
          </button>

          <button
            type="button"
            onClick={handleToggle}
            disabled={isPending}
            className="inline-flex min-h-9 items-center gap-1 rounded-xl border border-[#b5a4c8]/45 bg-white px-3 py-1.5 text-xs font-medium text-[#191421] hover:border-[#583E74]"
          >
            {item.isActive ? (
              <>
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                Shown
              </>
            ) : (
              <>
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                Hidden
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDelete}
            disabled={isPending}
            aria-label={`Delete ${item.workName}`}
            className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-xl border border-[#b5a4c8]/45 bg-white text-[#645975] hover:border-red-600 hover:text-red-600"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {error ? (
        <p className="mt-2 text-xs font-medium text-red-600">{error}</p>
      ) : null}
    </form>
  );
}

export function PricesListEditor({ items }: { items: PricingItem[] }) {
  const searchParams = useSearchParams();
  const { openAddPriceModal } = useAdminModals();
  const selectedCategory = searchParams.get("category") ?? "All";
  const q = (searchParams.get("q") ?? "").trim().toLowerCase();

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) set.add(item.category);
    return Array.from(set);
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const catMatch =
        selectedCategory === "All" || item.category === selectedCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        item.workName.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.notes.toLowerCase().includes(q)
      );
    });
  }, [items, q, selectedCategory]);

  return (
    <section className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-5 sm:p-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-lg font-semibold tracking-[-0.025em] text-[#191421]">
            Starting Price List ({filteredItems.length})
          </h1>
          <p className="text-xs text-[#645975]">
            Edits saved here update the public website immediately.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddPriceModal}
          className="inline-flex items-center gap-1 rounded-lg bg-[#583E74] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#462F5E]"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add price
        </button>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5">
        <Link
          href={q ? `/admin/prices?q=${encodeURIComponent(q)}` : "/admin/prices"}
          className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
            selectedCategory === "All"
              ? "bg-[#583E74] text-white"
              : "bg-[#F4F1F8] text-[#645975] hover:text-[#191421]"
          }`}
        >
          All
        </Link>
        {categories.map((cat) => {
          const params = new URLSearchParams();
          params.set("category", cat);
          if (q) params.set("q", q);
          return (
            <Link
              key={cat}
              href={`/admin/prices?${params.toString()}`}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                selectedCategory === cat
                  ? "bg-[#583E74] text-white"
                  : "bg-[#F4F1F8] text-[#645975] hover:text-[#191421]"
              }`}
            >
              {cat}
            </Link>
          );
        })}
      </div>

      <div className="mt-5 space-y-3">
        {filteredItems.length === 0 ? (
          <p className="rounded-xl bg-[#F4F1F8] p-6 text-center text-sm text-[#645975]">
            No pricing items match your current filter.
          </p>
        ) : (
          filteredItems.map((item) => <PriceRowEditor key={item.id} item={item} />)
        )}
      </div>
    </section>
  );
}
