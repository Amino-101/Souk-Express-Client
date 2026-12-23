import { useRef, useState } from "react";
import { ImagePlus, X, ChevronLeft, ChevronRight } from "lucide-react";
import { useUploadListingImage } from "../hooks/useListingBlueprint";
import { Spinner } from "./ui";
import type { ListingImage } from "../models/ListingModels";

const MAX_IMAGES = 10;

/** Upload, reorder and remove product photos (stored in Supabase Storage). */
export function ImageUploader({
  value,
  onChange,
}: {
  value: ListingImage[];
  onChange: (imgs: ListingImage[]) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const upload = useUploadListingImage();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(0);

  const emit = (imgs: ListingImage[]) => onChange(imgs.map((im, i) => ({ ...im, sort: i })));

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setError("");
    const room = MAX_IMAGES - value.length;
    const list = Array.from(files).slice(0, Math.max(0, room));
    setBusy(list.length);
    let next = [...value];
    for (const f of list) {
      try {
        const { url, key } = await upload.mutateAsync(f);
        next = [...next, { url, key, alt: "", sort: next.length }];
        emit(next);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Upload failed");
      } finally {
        setBusy((b) => b - 1);
      }
    }
    if (input.current) input.current.value = "";
  };

  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= value.length) return;
    const next = [...value];
    [next[i], next[j]] = [next[j], next[i]];
    emit(next);
  };

  return (
    <div>
      <div className="flex flex-wrap gap-3">
        {value.map((im, i) => (
          <div key={im.url} className="group relative h-24 w-24 overflow-hidden rounded-lg border border-gray-200 bg-gray-50">
            <img src={im.url} alt={im.alt || ""} className="h-full w-full object-cover" />
            {i === 0 ? <span className="absolute start-1 top-1 rounded bg-black/60 px-1 text-[10px] text-white">1</span> : null}
            <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
              <button type="button" className="p-1 text-white" onClick={() => move(i, -1)} aria-label="←"><ChevronLeft className="h-4 w-4" /></button>
              <button type="button" className="p-1 text-white" onClick={() => emit(value.filter((_, j) => j !== i))} aria-label="×"><X className="h-4 w-4" /></button>
              <button type="button" className="p-1 text-white" onClick={() => move(i, 1)} aria-label="→"><ChevronRight className="h-4 w-4" /></button>
            </div>
          </div>
        ))}
        {value.length < MAX_IMAGES ? (
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="flex h-24 w-24 flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-gray-300 text-xs text-gray-500 hover:border-main hover:text-main"
          >
            {busy > 0 ? <Spinner /> : <ImagePlus className="h-6 w-6" />}
            {value.length}/{MAX_IMAGES}
          </button>
        ) : null}
      </div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple className="hidden" onChange={(e) => onFiles(e.target.files)} />
      {error ? <p className="mt-1 text-xs text-rose-600">{error}</p> : null}
    </div>
  );
}
