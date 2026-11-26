"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { ChevronLeft, ChevronRight, PenLine, Search } from "lucide-react";
import { useEntries, useIsAuthed } from "@/lib/data-hooks";
import { MOODS, type DiaryEntry } from "@/lib/client-types";
import { sound } from "@/lib/sound";

function parseStickers(json: string): string[] {
  try {
    return JSON.parse(json) as string[];
  } catch {
    return [];
  }
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

export default function DiarySection() {
  const { data: entries = [], isLoading } = useEntries();
  const { authed } = useIsAuthed();
  const [q, setQ] = useState("");
  const [mood, setMood] = useState("");
  const [openIdx, setOpenIdx] = useState<number | null>(null);

  const filtered = useMemo(() => {
    return entries
      .filter((e) => (authed ? true : e.status === "published" && e.visibility === "public"))
      .filter((e) => (mood ? e.mood === mood : true))
      .filter((e) => (!q || e.title.toLowerCase().includes(q.toLowerCase()) || e.content.toLowerCase().includes(q.toLowerCase())));
  }, [entries, q, mood, authed]);

  const months = useMemo(() => {
    const set = new Map<string, DiaryEntry[]>();
    filtered.forEach((e) => {
      const d = new Date(e.entryDate);
      const key = d.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
      set.set(key, [...(set.get(key) || []), e]);
    });
    return Array.from(set.entries());
  }, [filtered]);

  const turn = (dir: 1 | -1) => {
    if (openIdx === null) return;
    const next = openIdx + dir;
    if (next >= 0 && next < filtered.length) {
      setOpenIdx(next);
      sound.pageTurn();
    }
  };

  return (
    <div>
      <header className="mb-8 text-center">
        <p className="font-handwriting text-2xl text-[#c89a9a]">pages of my heart</p>
        <h2 className="font-serif-display text-3xl font-semibold text-[#493344] sm:text-4xl">My Diary</h2>
      </header>

      <div className="mb-8 flex flex-col items-center gap-4">
        <div className="relative w-full max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#c89a9a]" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search my thoughts..."
            className="rounded-full border-[#f0d9e3] bg-white/70 pl-9 focus-visible:ring-[#d98ca6]"
            aria-label="Search diary entries"
          />
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <button
            onClick={() => setMood("")}
            className={`rounded-full border px-3 py-1.5 text-sm transition ${
              mood === "" ? "border-[#d98ca6] bg-[#d98ca6] text-white" : "border-[#f0d9e3] bg-white/70 text-[#493344] hover:bg-[#f8dce8]"
            }`}
          >
            All moods
          </button>
          {MOODS.map((m) => (
            <button
              key={m.name}
              onClick={() => setMood(mood === m.name ? "" : m.name)}
              className={`rounded-full border px-3 py-1.5 text-sm transition ${
                mood === m.name ? "border-[#d98ca6] bg-[#d98ca6] text-white" : "border-[#f0d9e3] bg-white/70 text-[#493344] hover:bg-[#f8dce8]"
              }`}
            >
              {m.name} {m.emoji}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-6 sm:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-56 animate-pulse rounded-2xl bg-white/60" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-5xl">🌙</p>
          <p className="mt-4 font-handwriting text-2xl text-[#8a6f7d]">Nothing here yet... some pages are still waiting to be written.</p>
        </div>
      ) : (
        <div className="space-y-10">
          {months.map(([month, monthEntries]) => (
            <div key={month}>
              <div className="mb-4 flex items-center gap-3">
                <span className="font-serif-display text-lg italic text-[#c89a9a]">{month}</span>
                <div className="h-px flex-1 bg-gradient-to-r from-[#f0d9e3] to-transparent" />
              </div>
              <div className="grid gap-6 sm:grid-cols-2">
                {monthEntries.map((e) => {
                  const idx = filtered.indexOf(e);
                  return (
                    <article
                      key={e.id}
                      onClick={() => {
                        setOpenIdx(idx);
                        sound.pageTurn();
                      }}
                      className="paper-texture group cursor-pointer rounded-2xl border border-[#f0d9e3] p-5 shadow-[0_6px_20px_rgba(200,154,154,0.15)] transition hover:-translate-y-1 hover:shadow-[0_14px_30px_rgba(200,154,154,0.25)]"
                      style={{ transform: `rotate(${((idx * 7) % 3) - 1}deg)` }}
                    >
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="rounded-full bg-[#f8dce8] px-3 py-1 text-xs font-medium text-[#493344]">
                          {e.mood} {e.moodEmoji}
                        </span>
                        <time className="text-xs text-[#8a6f7d]">{formatDate(e.entryDate)}</time>
                      </div>
                      <h3 className="font-serif-display text-xl font-semibold text-[#493344]">{e.title}</h3>
                      {e.imageUrl && (
                        <div className="relative mt-3 overflow-hidden rounded-xl">
                          <Image src={e.imageUrl} alt={e.title} width={480} height={300} className="h-36 w-full object-cover" />
                        </div>
                      )}
                      <p className="mt-3 line-clamp-3 whitespace-pre-line font-handwriting text-lg leading-snug text-[#6b5462]">
                        {e.content}
                      </p>
                      <div className="mt-3 flex items-center gap-2">
                        {parseStickers(e.stickers).map((s, i) => (
                          <span key={i} className="text-lg">{s}</span>
                        ))}
                        <span className="ml-auto flex items-center gap-1 text-xs text-[#c89a9a] opacity-0 transition group-hover:opacity-100">
                          <PenLine className="h-3 w-3" /> read page
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={openIdx !== null} onOpenChange={(o) => !o && setOpenIdx(null)}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto rounded-3xl border-[#f0d9e3] bg-[#fffdf8] p-0 pastel-scroll">
          <DialogTitle className="sr-only">Diary entry</DialogTitle>
          {openIdx !== null && filtered[openIdx] && (
            <div key={filtered[openIdx].id} className="page-turn-enter paper-texture relative rounded-3xl p-6 sm:p-10">
              <div className="mb-4 flex items-center justify-between gap-2">
                <span className="rounded-full bg-[#f8dce8] px-4 py-1.5 text-sm font-medium text-[#493344]">
                  {filtered[openIdx].mood} {filtered[openIdx].moodEmoji}
                </span>
                <time className="text-sm text-[#8a6f7d]">{formatDate(filtered[openIdx].entryDate)}</time>
              </div>
              <h3 className="font-serif-display text-2xl font-bold text-[#493344] sm:text-3xl">{filtered[openIdx].title}</h3>
              {filtered[openIdx].imageUrl && (
                <div className="relative mt-4 overflow-hidden rounded-2xl shadow-lg">
                  <Image src={filtered[openIdx].imageUrl} alt={filtered[openIdx].title} width={800} height={500} className="max-h-80 w-full object-cover" />
                </div>
              )}
              <p className="mt-5 whitespace-pre-line font-handwriting text-xl leading-relaxed text-[#5d4756]">
                {filtered[openIdx].content}
              </p>
              <div className="mt-4 flex gap-2">
                {parseStickers(filtered[openIdx].stickers).map((s, i) => (
                  <span key={i} className="text-2xl">{s}</span>
                ))}
              </div>
              <div className="mt-8 flex items-center justify-between border-t border-[#f0d9e3] pt-4">
                <Button variant="ghost" size="sm" onClick={() => turn(-1)} disabled={openIdx === 0} className="rounded-full hover:bg-[#f8dce8]">
                  <ChevronLeft className="h-4 w-4" /> Previous page
                </Button>
                <span className="text-xs text-[#8a6f7d]">
                  {openIdx + 1} / {filtered.length}
                </span>
                <Button variant="ghost" size="sm" onClick={() => turn(1)} disabled={openIdx === filtered.length - 1} className="rounded-full hover:bg-[#f8dce8]">
                  Next page <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
