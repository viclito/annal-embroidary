"use client";

import { useState, useTransition } from "react";
import { Eye, EyeOff, Plus, Trash2 } from "lucide-react";
import {
  createGalleryItemAction,
  deleteGalleryItemAction,
  toggleGalleryItemAction,
} from "@/actions/gallery";
import { ImageUploadField } from "@/components/image-upload-field";
import type { GalleryItem } from "@/db/schema";

export function GalleryManager({ items }: { items: GalleryItem[] }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [formKey, setFormKey] = useState(0);

  function handleCreate(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const res = await createGalleryItemAction(formData);
      if (res.ok) {
        setFormKey((k) => k + 1);
      } else {
        setError(res.error ?? "Failed to upload photo");
      }
    });
  }

  function handleToggle(item: GalleryItem) {
    startTransition(async () => {
      await toggleGalleryItemAction(item.id, !item.isActive);
    });
  }

  function handleDelete(item: GalleryItem) {
    if (!window.confirm(`Remove "${item.title}" from gallery?`)) return;
    startTransition(async () => {
      await deleteGalleryItemAction(item.id);
    });
  }

  return (
    <section className="rounded-2xl border border-[#b5a4c8]/30 bg-white p-5 sm:p-6">
      <h1 className="text-lg font-semibold tracking-[-0.025em] text-[#191421]">
        Shop Work Gallery ({items.length})
      </h1>
      <p className="mt-0.5 text-xs text-[#645975]">
        Upload real photos of finished blouses, saree pallus, and custom work to
        display on the public storefront.
      </p>

      <form
        key={formKey}
        action={handleCreate}
        className="mt-5 space-y-4 rounded-2xl border border-[#b5a4c8]/30 bg-[#FAF8FC] p-4"
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-[#645975]">
              Photo Title
            </label>
            <input
              name="title"
              required
              placeholder="e.g. Kanjeevaram Bridal Blouse"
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

        <ImageUploadField
          name="imageUrl"
          folder="gallery"
          label="Finished Work Photo"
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
          {isPending ? "Saving..." : "Add to Storefront"}
        </button>
      </form>

      {items.length === 0 ? (
        <p className="mt-5 rounded-xl bg-[#F4F1F8] p-6 text-center text-sm text-[#645975]">
          No shop photos uploaded yet. Upload your first real embroidery photo
          above.
        </p>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {items.map((item) => (
            <div
              key={item.id}
              className={`overflow-hidden rounded-2xl border ${
                item.isActive
                  ? "border-[#b5a4c8]/35 bg-white"
                  : "border-dashed border-[#b5a4c8]/60 bg-[#F4F1F8] opacity-75"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.imageUrl}
                alt={item.title}
                className="aspect-[4/3] w-full object-cover"
              />
              <div className="flex items-center justify-between gap-2 p-3.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#191421]">
                    {item.title}
                  </p>
                  <p className="text-xs text-[#645975]">{item.category}</p>
                </div>

                <div className="flex items-center gap-1.5">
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
                    aria-label={`Delete ${item.title}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#b5a4c8]/45 text-[#645975] hover:border-red-600 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
