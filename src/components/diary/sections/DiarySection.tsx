"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { DayButton, DayPicker, type DayButtonProps } from "react-day-picker";
import "react-day-picker/style.css";
import { CalendarDays, ChevronLeft, ChevronRight, PenLine, Search, X } from "lucide-react";
import { useEntries, useIsAuthed } from "@/lib/data-hooks";
import { MOODS, type DiaryEntry } from "@/lib/client-types";
import { sound } from "@/lib/sound";
import MarkdownProse, { stripMarkdown } from "../MarkdownProse";
import type { CSSProperties } from "react";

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

function sameDay(a: Date, iso: string): boolean {
  const d = new Date(iso);
  return d.getFullYear() === a.getFullYear() && d.getMonth() === a.getMonth() && d.getDate() === a.getDate();
}

export default function DiarySection() {
  const { data: entries = [], isLoading } = useEntries();
  const { authed } = useIsAuthed();
  const [q, setQ] = useState("");
  const [mood, setMood] = useState("");
  const [calendarDate, setCalendarDate] = useState<Date | undefined>(undefined);
  const [calOpen, setCalOpen] = useState(false);
  const [openIdx, setOpenIdx] = useState<number | null>(null);

  /** Dates that have at least one visible entry — used for petal markers. */
  const entryDates = useMemo(() => entries.map((e) => new Date(e.entryDate)), [entries]);

  const filtered = useMemo(() => {
    return entries
      .filter((e) => (authed ? true : e.status === "published" && e.visibility === "public"))
      .filter((e) => (mood ? e.mood === mood : true))
      .filter((e) => (calendarDate ? sameDay(calendarDate, e.entryDate) : true))
      .filter((e) => (!q || e.title.toLowerCase().includes(q.toLowerCase()) || e.content.toLowerCase().includes(q.toLowerCase())));
  }, [entries, q, mood, calendarDate, authed]);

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

  const pickFromCalendar = (date: Date | undefined) => {
    setCalendarDate(date);
    setCalOpen(false);
    sound.chime();
  };

  return (
    <div>
      <header className="mb-8 text-center">
        <p className="font-handwriting text-2xl text-rosegold">pages of my heart</p>
        <h2 className="font-serif-display text-3xl font-semibold text-ink sm:text-4xl">My Diary</h2>
      </header>

      <div className="mb-8 flex flex-col items-center gap-4">
        <div className="relative w-full max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-rosegold" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search my thoughts..."
            className="rounded-full border-line bg-sheet/70 pl-9 focus-visible:ring-brand"
            aria-label="Search diary entries"
          />
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Popover open={calOpen} onOpenChange={setCalOpen}>
            <PopoverTrigger asChild>
              <button
                className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition ${
                  calendarDate
                    ? "border-brand bg-brand text-on-brand"
                    : "border-line bg-sheet/70 text-ink hover:bg-blush"
                }`}
                aria-label="Browse entries by date"
              >
                <CalendarDays className="h-4 w-4" />
                {calendarDate ? formatDate(calendarDate.toISOString()) : "Browse by date"}
              </button>
            </PopoverTrigger>
            <PopoverContent align="center" className="w-auto rounded-3xl border-line bg-sheet p-3">
              <div className="diary-calendar">
                <DayPicker
                  mode="single"
                  selected={calendarDate}
                  onSelect={pickFromCalendar}
                  modifiers={{ hasEntry: entryDates }}
                  modifiersClassNames={{ hasEntry: "rdp-has-entry" }}
                  components={{
                    DayButton: (props: DayButtonProps) => (
                      <DayButtonWithDot {...props} hasEntry={entryDates.some((d) => sameDay(props.day.date, d.toISOString()))} />
                    ),
                  }}
                  classNames={{
                    selected: "rdp-selected-brand",
                  }}
                />
              </div>
              {calendarDate && (
                <div className="mt-1 flex justify-center">
                  <Button variant="ghost" size="sm" className="rounded-full text-mut hover:bg-blush" onClick={() => pickFromCalendar(undefined)}>
                    <X className="h-3.5 w-3.5" /> Show all entries
                  </Button>
                </div>
              )}
            </PopoverContent>
          </Popover>
          <button
            onClick={() => setMood("")}
            className={`rounded-full border px-3 py-1.5 text-sm transition ${
              mood === "" ? "border-brand bg-brand text-on-brand" : "border-line bg-sheet/70 text-ink hover:bg-blush"
            }`}
          >
            All moods
          </button>
          {MOODS.map((m) => (
            <button
              key={m.name}
              onClick={() => setMood(mood === m.name ? "" : m.name)}
              className={`rounded-full border px-3 py-1.5 text-sm transition ${
                mood === m.name ? "border-brand bg-brand text-on-brand" : "border-line bg-sheet/70 text-ink hover:bg-blush"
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
            <div key={i} className="h-56 animate-pulse rounded-2xl bg-sheet/60" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-5xl">🌙</p>
          <p className="mt-4 font-handwriting text-2xl text-mut">Nothing here yet... some pages are still waiting to be written.</p>
        </div>
      ) : (
        <div className="space-y-10">
          {months.map(([month, monthEntries]) => (
            <div key={month}>
              <div className="mb-4 flex items-center gap-3">
                <span className="font-serif-display text-lg italic text-rosegold">{month}</span>
                <div className="h-px flex-1 bg-gradient-to-r from-line to-transparent" />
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
                      className="tilt-card paper-texture group cursor-pointer rounded-2xl border border-line p-5 shadow-[0_6px_20px_var(--glass-shadow)] transition hover:-translate-y-1 hover:shadow-[0_14px_30px_var(--glass-shadow)]"
                      style={{ "--tilt": `${((idx * 7) % 3) - 1}deg` } as CSSProperties}
                    >
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="rounded-full bg-blush px-3 py-1 text-xs font-medium text-ink">
                          {e.mood} {e.moodEmoji}
                        </span>
                        <time className="text-xs text-mut">{formatDate(e.entryDate)}</time>
                      </div>
                      <h3 className="font-serif-display text-xl font-semibold text-ink">{e.title}</h3>
                      {e.imageUrl && (
                        <div className="relative mt-3 overflow-hidden rounded-xl">
                          <Image src={e.imageUrl} alt={e.title} width={480} height={300} className="h-36 w-full object-cover" />
                        </div>
                      )}
                      <p className="mt-3 line-clamp-3 diary-prose whitespace-pre-line text-lg leading-snug text-ink-soft">
                        {stripMarkdown(e.content)}
                      </p>
                      <div className="mt-3 flex items-center gap-2">
                        {parseStickers(e.stickers).map((s, i) => (
                          <span key={i} className="text-lg">{s}</span>
                        ))}
                        <span className="ml-auto flex items-center gap-1 text-xs text-rosegold opacity-0 transition group-hover:opacity-100">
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
        <DialogContent className="pastel-scroll max-h-[90vh] max-w-2xl overflow-y-auto rounded-3xl border-line bg-paper p-0">
          <DialogTitle className="sr-only">Diary entry</DialogTitle>
          {openIdx !== null && filtered[openIdx] && (
            <div key={filtered[openIdx].id} className="page-turn-enter paper-texture relative rounded-3xl p-6 sm:p-10">
              <div className="mb-4 flex items-center justify-between gap-2">
                <span className="rounded-full bg-blush px-4 py-1.5 text-sm font-medium text-ink">
                  {filtered[openIdx].mood} {filtered[openIdx].moodEmoji}
                </span>
                <time className="text-sm text-mut">{formatDate(filtered[openIdx].entryDate)}</time>
              </div>
              <h3 className="font-serif-display text-2xl font-bold text-ink sm:text-3xl">{filtered[openIdx].title}</h3>
              {filtered[openIdx].imageUrl && (
                <div className="relative mt-4 overflow-hidden rounded-2xl shadow-lg">
                  <Image src={filtered[openIdx].imageUrl} alt={filtered[openIdx].title} width={800} height={500} className="max-h-80 w-full object-cover" />
                </div>
              )}
              <div className="mt-5">
                <MarkdownProse text={filtered[openIdx].content} className="leading-relaxed" />
              </div>
              <div className="mt-4 flex gap-2">
                {parseStickers(filtered[openIdx].stickers).map((s, i) => (
                  <span key={i} className="text-2xl">{s}</span>
                ))}
              </div>
              <div className="mt-8 flex items-center justify-between border-t border-line pt-4">
                <Button variant="ghost" size="sm" onClick={() => turn(-1)} disabled={openIdx === 0} className="rounded-full hover:bg-blush">
                  <ChevronLeft className="h-4 w-4" /> Previous page
                </Button>
                <span className="text-xs text-mut">
                  {openIdx + 1} / {filtered.length}
                </span>
                <Button variant="ghost" size="sm" onClick={() => turn(1)} disabled={openIdx === filtered.length - 1} className="rounded-full hover:bg-blush">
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

/** Day button with a petal dot under dates that have entries. */
function DayButtonWithDot({ hasEntry, ...props }: DayButtonProps & { hasEntry: boolean }) {
  return (
    <span className="relative inline-flex items-center justify-center">
      <DayButton {...props} />
      {hasEntry && (
        <span aria-hidden className="absolute bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-brand" />
      )}
    </span>
  );
}
