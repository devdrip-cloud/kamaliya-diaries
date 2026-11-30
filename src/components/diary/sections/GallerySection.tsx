"use client";
import type { CSSProperties } from "react";

import { useMemo, useState } from "react";
import Image from "next/image";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { X } from "lucide-react";
import { useGallery } from "@/lib/data-hooks";
import { sound } from "@/lib/sound";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export default function GallerySection() {
  const { data: images = [], isLoading } = useGallery();
  const [category, setCategory] = useState("");
  const [open, setOpen] = useState<number | null>(null);

  const categories = useMemo(() => Array.from(new Set(images.map((i) => i.category))), [images]);
  const filtered = category ? images.filter((i) => i.category === category) : images;

  return (
    <div>
      <header className="mb-8 text-center">
        <p className="font-handwriting text-2xl text-rosegold">through my lens</p>
        <h2 className="font-serif-display text-3xl font-semibold text-ink sm:text-4xl">My Gallery</h2>
      </header>

      <div className="mb-8 flex flex-wrap justify-center gap-2">
        <button
          onClick={() => setCategory("")}
          className={`rounded-full border px-4 py-1.5 text-sm transition ${
            category === "" ? "border-brand bg-brand text-on-brand" : "border-line bg-sheet/70 text-ink hover:bg-blush"
          }`}
        >
          All
        </button>
        {categories.map((c) => (
          <button
            key={c}
            onClick={() => setCategory(category === c ? "" : c)}
            className={`rounded-full border px-4 py-1.5 text-sm transition ${
              category === c ? "border-brand bg-brand text-on-brand" : "border-line bg-sheet/70 text-ink hover:bg-blush"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="columns-2 gap-4 md:columns-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="mb-4 h-52 animate-pulse rounded-xl bg-sheet/60" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-5xl">🖼️</p>
          <p className="mt-4 font-handwriting text-2xl text-mut">The gallery is waiting for its first photograph.</p>
        </div>
      ) : (
        <div className="columns-2 gap-4 md:columns-3 [column-fill:_balance]">
          {filtered.map((img, i) => (
            <button
              key={img.id}
              onClick={() => {
                setOpen(i);
                sound.chime();
              }}
              className="polaroid tilt-card mb-4 block w-full break-inside-avoid"
              style={{ "--tilt": `${(((i * 7) % 5) - 2)}deg` } as CSSProperties}
              aria-label={`View photo: ${img.caption || "untitled"}`}
            >
              <div className="relative overflow-hidden rounded-sm">
                <Image
                  src={img.url}
                  alt={img.caption || "Gallery photo"}
                  width={600}
                  height={i % 3 === 0 ? 750 : 450}
                  loading="lazy"
                  className="w-full object-cover"
                  sizes="(max-width: 768px) 45vw, 30vw"
                />
              </div>
              <div className="pt-2">
                {img.caption && <p className="font-handwriting text-lg leading-tight text-ink">{img.caption}</p>}
                <p className="text-[10px] uppercase tracking-widest text-rosegold">{formatDate(img.imageDate)} · {img.category}</p>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Lightbox */}
      <Dialog open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent
          showCloseButton={false}
          className="max-h-[95vh] max-w-4xl overflow-hidden rounded-2xl border-none bg-black/80 p-2"
        >
          <DialogTitle className="sr-only">Photo lightbox</DialogTitle>
          {open !== null && filtered[open] && (
            <div className="group relative">
              <Image
                src={filtered[open].url}
                alt={filtered[open].caption || "Gallery photo"}
                width={1200}
                height={900}
                className="max-h-[75vh] w-full rounded-lg object-contain"
              />
              <div className="absolute inset-x-0 bottom-0 rounded-b-lg bg-gradient-to-t from-black/70 to-transparent p-5">
                {filtered[open].caption && (
                  <p className="font-handwriting text-xl text-white">{filtered[open].caption}</p>
                )}
                <p className="text-xs uppercase tracking-widest text-white/70">
                  {formatDate(filtered[open].imageDate)} · {filtered[open].category}
                </p>
              </div>
              <button
                onClick={() => setOpen(null)}
                className="absolute right-3 top-3 rounded-full bg-black/50 p-2 text-white transition hover:bg-black/70"
                aria-label="Close photo"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
