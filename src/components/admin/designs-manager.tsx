"use client";

import { useState, useTransition } from "react";
import { Eye, EyeOff, Plus, Trash2 } from "lucide-react";
import {
  createDesignAction,
  deleteDesignAction,
  toggleDesignAction,
} from "@/actions/designs";
import { ImageUploadField } from "@/components/image-upload-field";
import type { DesignItem } from "@/db/schema";

export function DesignsManager({ items }: { items: DesignItem[] }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [formKey, setFormKey] = useState(0);

  function handleCreate(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const res = await createDesignAction(formData);
      if (res.ok) {
        setFormKey((k) => k + 1);
      } else {
        setError(res.error ?? "Could not save design");
      }
    });
  }

  function handleToggle(item: DesignItem) {
    startTransition(async () => {
      await toggleDesignAction(item.id, !item.isActive);
    });
  }

  function handleDelete(item: DesignItem) {
    if (!window.confirm(`Delete design "${item.designCode}"?`)) return;
    startTransition(async () => {
      await deleteDesignAction(item.id);
    });
  }

  return (
    <section className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-5 sm:p-6">
      <h1 className="text-lg font-semibold tracking-[-0.025em] text-[#191421]">
        Saved Design Codes ({items.length})
      </h1>
      <p className="mt-0.5 text-xs text-[#645975]">
        Save recurring .dst / pattern codes so you can attach them to new orders
        in one click and let customers reference them in quotes.
      </p>

      <form
        key={formKey}
        action={handleCreate}
        className="mt-5 space-y-4 rounded-2xl border border-[#b5a4c8]/30 bg-[#FAF8FC] p-4"
      >
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
              Design Code
            </label>
            <input
              name="designCode"
              required
              placeholder="e.g. PEACOCK-04"
              className="mt-1 w-full rounded-xl border border-[#b5a4c8]/35 bg-white px-3 py-2 text-sm font-semibold uppercase text-[#191421] placeholder:normal-case focus:border-[#583E74] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
              Design Title
            </label>
            <input
              name="title"
              required
              placeholder="e.g. Bridal Peacock Zari Back"
              className="mt-1 w-full rounded-xl border border-[#b5a4c8]/35 bg-white px-3 py-2 text-sm text-[#191421] focus:border-[#583E74] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
              Category
            </label>
            <input
              name="category"
              required
              defaultValue="Bridal Blouses"
              className="mt-1 w-full rounded-xl border border-[#b5a4c8]/35 bg-white px-3 py-2 text-sm text-[#191421] focus:border-[#583E74] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
            Thread / .DST Notes (Optional)
          </label>
          <input
            name="threadNotes"
            placeholder="e.g. 12-needle gold zari + maroon silk, 20x48 frame"
            className="mt-1 w-full rounded-xl border border-[#b5a4c8]/35 bg-white px-3 py-2 text-sm text-[#191421] focus:border-[#583E74] focus:outline-none"
          />
        </div>

        <ImageUploadField
          name="imageUrl"
          folder="gallery"
          label="Sample Photo (Optional)"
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
          {isPending ? "Saving..." : "Save Design"}
        </button>
      </form>

      {items.length === 0 ? (
        <p className="mt-5 rounded-xl bg-[#F4F1F8] p-6 text-center text-sm text-[#645975]">
          No saved design codes yet.
        </p>
      ) : (
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {items.map((item) => (
            <div
              key={item.id}
              className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 ${
                item.isActive
                  ? "border-[#b5a4c8]/35 bg-white"
                  : "border-dashed border-[#b5a4c8]/60 bg-[#F4F1F8] opacity-75"
              }`}
            >
              <div className="flex items-start gap-3">
                {item.imageUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className="h-14 w-14 shrink-0 rounded-xl border border-[#b5a4c8]/35 object-cover"
                  />
                ) : null}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="tabular-nums rounded-full bg-[#583E74] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                      {item.designCode}
                    </span>
                    <span className="text-[11px] font-medium text-[#645975]">
                      {item.category}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-[#191421]">
                    {item.title}
                  </p>
                  {item.threadNotes ? (
                    <p className="mt-0.5 text-xs text-[#645975]">
                      {item.threadNotes}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="flex items-center justify-end gap-1.5 border-t border-[#b5a4c8]/20 pt-2.5">
                <button
                  type="button"
                  onClick={() => handleToggle(item)}
                  disabled={isPending}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#b5a4c8]/45 px-2.5 text-xs font-medium text-[#191421] hover:border-[#583E74]"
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
                  onClick={() => handleDelete(item)}
                  disabled={isPending}
                  aria-label={`Delete design ${item.designCode}`}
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
