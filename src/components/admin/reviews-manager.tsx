"use client";

import { useState, useTransition } from "react";
import { Eye, EyeOff, Plus, Star, Trash2 } from "lucide-react";
import {
  createReviewAction,
  deleteReviewAction,
  toggleReviewAction,
} from "@/actions/reviews";
import { ImageUploadField } from "@/components/image-upload-field";
import type { Review } from "@/db/schema";

export function ReviewsManager({ items }: { items: Review[] }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [formKey, setFormKey] = useState(0);

  function handleCreate(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const res = await createReviewAction(formData);
      if (res.ok) {
        setFormKey((k) => k + 1);
      } else {
        setError(res.error ?? "Could not save review");
      }
    });
  }

  function handleToggle(item: Review) {
    startTransition(async () => {
      await toggleReviewAction(item.id, !item.isActive);
    });
  }

  function handleDelete(item: Review) {
    if (!window.confirm(`Delete review from "${item.customerName}"?`)) return;
    startTransition(async () => {
      await deleteReviewAction(item.id);
    });
  }

  return (
    <section className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-5 sm:p-6">
      <h1 className="text-lg font-semibold tracking-[-0.025em] text-[#191421]">
        Customer Reviews ({items.length})
      </h1>
      <p className="mt-0.5 text-xs text-[#645975]">
        Add real feedback from walk-in or WhatsApp customers to display on the
        landing page.
      </p>

      <form
        key={formKey}
        action={handleCreate}
        className="mt-5 space-y-4 rounded-2xl border border-[#b5a4c8]/30 bg-[#FAF8FC] p-4"
      >
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
              Customer Name
            </label>
            <input
              name="customerName"
              required
              placeholder="e.g. Divya M."
              className="mt-1 w-full rounded-xl border border-[#b5a4c8]/35 bg-white px-3 py-2 text-sm text-[#191421] focus:border-[#583E74] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
              Garment / Work
            </label>
            <input
              name="garmentType"
              required
              placeholder="e.g. Bridal Silk Blouse"
              className="mt-1 w-full rounded-xl border border-[#b5a4c8]/35 bg-white px-3 py-2 text-sm text-[#191421] focus:border-[#583E74] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
              Rating
            </label>
            <select
              name="rating"
              defaultValue="5"
              className="mt-1 w-full rounded-xl border border-[#b5a4c8]/35 bg-white px-3 py-2 text-sm text-[#191421] focus:border-[#583E74] focus:outline-none"
            >
              <option value="5">5 Stars</option>
              <option value="4">4 Stars</option>
              <option value="3">3 Stars</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
            Customer Comment
          </label>
          <textarea
            name="comment"
            rows={2}
            required
            placeholder="What they liked about the stitching, alignment, or delivery..."
            className="mt-1 w-full rounded-xl border border-[#b5a4c8]/35 bg-white px-3 py-2 text-sm text-[#191421] focus:border-[#583E74] focus:outline-none"
          />
        </div>

        <ImageUploadField
          name="photoUrl"
          folder="gallery"
          label="Garment Photo (Optional)"
        />

        {error ? (
          <p className="text-xs font-medium text-red-600">{error}</p>
        ) : null}

        <button
          type="submit"
          disabled={isPending}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-[#583E74] px-4 py-2 text-xs font-medium text-white hover:bg-[#462F5E] disabled:opacity-60"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          {isPending ? "Saving..." : "Publish Review"}
        </button>
      </form>

      {items.length === 0 ? (
        <p className="mt-5 rounded-xl bg-[#F4F1F8] p-6 text-center text-sm text-[#645975]">
          No customer reviews added yet.
        </p>
      ) : (
        <div className="mt-5 space-y-3">
          {items.map((rev) => (
            <div
              key={rev.id}
              className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center ${
                rev.isActive
                  ? "border-[#b5a4c8]/30 bg-white"
                  : "border-dashed border-[#b5a4c8]/60 bg-[#F4F1F8] opacity-75"
              }`}
            >
              <div className="flex items-start gap-3">
                {rev.photoUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={rev.photoUrl}
                    alt={rev.garmentType}
                    className="h-12 w-12 shrink-0 rounded-xl object-cover"
                  />
                ) : null}
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-[#191421]">
                      {rev.customerName}
                    </p>
                    <span className="rounded-full bg-[#F4F1F8] px-2 py-0.5 text-[11px] font-medium text-[#583E74]">
                      {rev.garmentType}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-[#583E74]">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star
                          key={idx}
                          className="h-3 w-3 fill-current"
                          aria-hidden="true"
                        />
                      ))}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#645975]">
                    &ldquo;{rev.comment}&rdquo;
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleToggle(rev)}
                  disabled={isPending}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#b5a4c8]/45 px-2.5 text-xs font-medium text-[#191421] hover:border-[#583E74]"
                >
                  {rev.isActive ? (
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
                  onClick={() => handleDelete(rev)}
                  disabled={isPending}
                  aria-label={`Delete review from ${rev.customerName}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#b5a4c8]/45 text-[#645975] hover:border-red-600 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
