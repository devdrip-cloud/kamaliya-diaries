"use client";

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
        <p className="font-handwriting text-2xl text-[#c89a9a]">taped into my scrapbook</p>
        <h2 className="font-serif-display text-3xl font-semibold text-[#493344] sm:text-4xl">My Memories</h2>
      </header>

      {isLoading ? (
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-72 animate-pulse rounded-lg bg-white/60" />
          ))}
        </div>
      ) : ordered.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-5xl">📷</p>
          <p className="mt-4 font-handwriting text-2xl text-[#8a6f7d]">The scrapbook is empty for now — beautiful memories are on their way.</p>
        </div>
      ) : (
        <>
          {featured && (
            <div className="mb-12">
              <p className="mb-3 flex items-center gap-2 text-sm font-medium uppercase tracking-widest text-[#c89a9a]">
                <Star className="h-4 w-4 fill-[#c89a9a]" /> Featured memory
              </p>
              <button
                onClick={() => {
                  setOpenIdx(0);
                  sound.crinkle();
                }}
                className="polaroid mx-auto block max-w-md rotate-[-2deg]"
                aria-label={`Open featured memory: ${featured.title}`}
              >
                <div className="relative overflow-hidden">
                  <Image src={featured.imageUrl} alt={featured.title} width={640} height={480} className="h-64 w-full object-cover" />
                </div>
                <p className="mt-3 font-serif-display text-xl text-[#493344]">{featured.title}</p>
                <p className="font-handwriting text-lg text-[#8a6f7d]">{featured.caption}</p>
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
                  className="polaroid"
                  style={{ transform: `rotate(${(((i * 13) % 5) - 2)}deg)` }}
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
                  <p className="mt-3 text-center font-serif-display text-lg text-[#493344]">{m.title}</p>
                  <p className="text-center font-handwriting text-base leading-tight text-[#8a6f7d]">{m.caption}</p>
                  <p className="mt-1 text-center text-[11px] uppercase tracking-wider text-[#c89a9a]">{formatDate(m.memoryDate)}</p>
                </button>
              );
            })}
          </div>
        </>
      )}

      <Dialog open={openIdx !== null} onOpenChange={(o) => !o && setOpenIdx(null)}>
        <DialogContent className="max-w-xl rounded-3xl border-[#f0d9e3] bg-[#fffdf8] p-6 sm:p-8">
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
              <h3 className="mt-5 text-center font-serif-display text-2xl font-bold text-[#493344]">{ordered[openIdx].title}</h3>
              <p className="mt-2 text-center font-handwriting text-xl text-[#8a6f7d]">{ordered[openIdx].caption}</p>
              <p className="mt-1 text-center text-xs uppercase tracking-widest text-[#c89a9a]">{formatDate(ordered[openIdx].memoryDate)}</p>
              <div className="mt-6 flex items-center justify-between border-t border-[#f0d9e3] pt-4">
                <button onClick={() => turn(-1)} disabled={openIdx === 0} className="flex items-center gap-1 rounded-full px-3 py-1.5 text-sm text-[#8a6f7d] transition hover:bg-[#f8dce8] disabled:opacity-40">
                  <ChevronLeft className="h-4 w-4" /> Previous
                </button>
                <span className="text-xs text-[#8a6f7d]">{openIdx + 1} / {ordered.length}</span>
                <button onClick={() => turn(1)} disabled={openIdx === ordered.length - 1} className="flex items-center gap-1 rounded-full px-3 py-1.5 text-sm text-[#8a6f7d] transition hover:bg-[#f8dce8] disabled:opacity-40">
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
