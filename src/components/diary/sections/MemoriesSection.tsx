"use client";
import type { CSSProperties } from "react";

import { useState } from "react";
import Image from "next/image";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { ChevronLeft, ChevronRight, Star } from "lucide-react";
import { useMemories } from "@/lib/data-hooks";
import { type Memory } from "@/lib/client-types";
import { sound } from "@/lib/sound";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export default function MemoriesSection() {
  const { data: memories = [], isLoading } = useMemories();
  const [openIdx, setOpenIdx] = useState<number | null>(null);

  const featured = memories.find((m) => m.featured);
  const rest = memories.filter((m) => m.id !== featured?.id);
  const ordered = featured ? [featured, ...rest] : rest;

  const turn = (dir: 1 | -1) => {
    if (openIdx === null) return;
    const next = openIdx + dir;
    if (next >= 0 && next < ordered.length) {
      setOpenIdx(next);
      sound.crinkle();
    }
  };

  return (
    <div>
      <header className="mb-8 text-center">
        <p className="font-handwriting text-2xl text-rosegold">taped into my scrapbook</p>
        <h2 className="font-serif-display text-3xl font-semibold text-ink sm:text-4xl">My Memories</h2>
      </header>

      {isLoading ? (
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-72 animate-pulse rounded-lg bg-sheet/60" />
          ))}
        </div>
      ) : ordered.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-5xl">📷</p>
          <p className="mt-4 font-handwriting text-2xl text-mut">The scrapbook is empty for now — beautiful memories are on their way.</p>
        </div>
      ) : (
        <>
          {featured && (
            <div className="mb-12">
              <p className="mb-3 flex items-center gap-2 text-sm font-medium uppercase tracking-widest text-rosegold">
                <Star className="h-4 w-4 fill-rosegold" /> Featured memory
              </p>
              <button
                onClick={() => {
                  setOpenIdx(0);
                  sound.crinkle();
                }}
                className="tilt-card polaroid mx-auto block max-w-md"
                style={{ "--tilt": "-2deg" } as CSSProperties}
                aria-label={`Open featured memory: ${featured.title}`}
              >
                <div className="relative overflow-hidden">
                  <Image src={featured.imageUrl} alt={featured.title} width={640} height={480} className="h-64 w-full object-cover" />
                </div>
                <p className="mt-3 font-serif-display text-xl text-ink">{featured.title}</p>
                <p className="diary-prose text-lg leading-snug text-mut">{featured.caption}</p>
              </button>
            </div>
          )}
          <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-3">
            {rest.map((m: Memory, i) => {
              const idx = ordered.indexOf(m);
              return (
                <button
                  key={m.id}
                  onClick={() => {
                    setOpenIdx(idx);
                    sound.crinkle();
                  }}
                  className="polaroid tilt-card"
                  style={{ "--tilt": `${(((i * 13) % 5) - 2)}deg` } as CSSProperties}
                  aria-label={`Open memory: ${m.title}`}
                >
                  <div className="relative overflow-hidden">
                    <Image
                      src={m.imageUrl}
                      alt={m.title}
                      width={480}
                      height={400}
                      loading="lazy"
                      className="h-52 w-full object-cover"
                    />
                    <span className="absolute -right-2 -top-3 text-2xl drop-shadow" aria-hidden>{m.sticker}</span>
                  </div>
                  <p className="mt-3 text-center font-serif-display text-lg text-ink">{m.title}</p>
                  <p className="diary-prose text-center text-base leading-tight text-mut">{m.caption}</p>
                  <p className="mt-1 text-center text-[11px] uppercase tracking-wider text-rosegold">{formatDate(m.memoryDate)}</p>
                </button>
              );
            })}
          </div>
        </>
      )}

      <Dialog open={openIdx !== null} onOpenChange={(o) => !o && setOpenIdx(null)}>
        <DialogContent className="max-w-xl rounded-3xl border-line bg-paper p-6 sm:p-8">
          <DialogTitle className="sr-only">Memory</DialogTitle>
          {openIdx !== null && ordered[openIdx] && (
            <div key={ordered[openIdx].id} className="page-turn-enter">
              <div className="relative overflow-hidden rounded-2xl shadow-lg">
                <Image
                  src={ordered[openIdx].imageUrl}
                  alt={ordered[openIdx].title}
                  width={800}
                  height={600}
                  className="max-h-[55vh] w-full object-cover"
                />
                <span className="absolute -right-1 -top-4 text-4xl drop-shadow-lg" aria-hidden>{ordered[openIdx].sticker}</span>
              </div>
              <h3 className="mt-5 text-center font-serif-display text-2xl font-bold text-ink">{ordered[openIdx].title}</h3>
              <p className="diary-prose mt-2 text-center text-xl text-mut">{ordered[openIdx].caption}</p>
              <p className="mt-1 text-center text-xs uppercase tracking-widest text-rosegold">{formatDate(ordered[openIdx].memoryDate)}</p>
              <div className="mt-6 flex items-center justify-between border-t border-line pt-4">
                <button onClick={() => turn(-1)} disabled={openIdx === 0} className="flex items-center gap-1 rounded-full px-3 py-1.5 text-sm text-mut transition hover:bg-blush disabled:opacity-40">
                  <ChevronLeft className="h-4 w-4" /> Previous
                </button>
                <span className="text-xs text-mut">{openIdx + 1} / {ordered.length}</span>
                <button onClick={() => turn(1)} disabled={openIdx === ordered.length - 1} className="flex items-center gap-1 rounded-full px-3 py-1.5 text-sm text-mut transition hover:bg-blush disabled:opacity-40">
                  Next <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
