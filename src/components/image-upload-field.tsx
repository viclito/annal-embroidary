"use client";

import { useRef, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";

export function ImageUploadField({
  name,
  folder,
  label,
  initialUrl = "",
  onUrlChange,
}: {
  name: string;
  folder: "quotes" | "orders" | "gallery";
  label: string;
  initialUrl?: string;
  onUrlChange?: (url: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState(initialUrl);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setError(null);
    setUploading(true);

    try {
      const body = new FormData();
      body.append("file", file);
      body.append("folder", folder);

      const res = await fetch("/api/upload", {
        method: "POST",
        body,
      });

      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setError(data.error ?? "Upload failed.");
        return;
      }

      setUrl(data.url);
      onUrlChange?.(data.url);
    } catch {
      setError("Network error while uploading image.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function handleRemove() {
    setUrl("");
    setError(null);
    onUrlChange?.("");
  }

  return (
    <div>
      <input type="hidden" name={name} value={url} />
      <label className="block text-xs font-medium text-[var(--ink)]">
        {label}
      </label>

      {url ? (
        <div className="mt-1.5 flex items-center justify-between gap-3 rounded-2xl border border-[#b5a4c8]/40 bg-white p-2.5">
          <div className="flex min-w-0 items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={url}
              alt="Uploaded reference"
              className="h-14 w-14 shrink-0 rounded-xl object-cover"
            />
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[var(--ink)]">
                Photo attached
              </p>
              <p className="text-[11px] text-[var(--muted)]">
                Saved cleanly to Cloudinary
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRemove}
            aria-label="Remove uploaded photo"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#b5a4c8]/40 text-[var(--muted)] hover:border-red-600 hover:text-red-600"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <div className="mt-1.5">
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            onChange={handleFileChange}
            className="sr-only"
            id={`upload-${name}-${folder}`}
          />
          <label
            htmlFor={`upload-${name}-${folder}`}
            className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-[#b5a4c8]/70 bg-white px-4 py-3 text-xs font-medium text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--ink)]"
          >
            {uploading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" aria-hidden="true" />
                <span>Uploading photo...</span>
              </>
            ) : (
              <>
                <ImagePlus className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                <span>Attach blouse, saree, or design photo (Max 5 MB)</span>
              </>
            )}
          </label>
        </div>
      )}

      {error ? <p className="mt-1.5 text-xs text-red-600">{error}</p> : null}
    </div>
  );
}
