"use client";

import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Clock, Lock } from "lucide-react";
import { useLetters, useIsAuthed } from "@/lib/data-hooks";
import { LETTER_KINDS, type Letter } from "@/lib/client-types";
import { sound } from "@/lib/sound";
import MarkdownProse from "../MarkdownProse";
import type { CSSProperties } from "react";

const KIND_EMOJI: Record<string, string> = {
  Future: "🌅",
  Younger: "🧸",
  Reflection: "🌙",
  Unsent: "💌",
  Dreams: "✨",
  Lessons: "📚",
};

/** True when a letter's time capsule has not unlocked yet (and viewer is not admin). */
function isLocked(letter: Letter, authed: boolean, now: number): boolean {
  return (
    !authed && !!letter.unlockAt && new Date(letter.unlockAt).getTime() > now
  );
}

function formatCountdown(target: string, now: number): string {
  const ms = new Date(target).getTime() - now;
  const days = Math.max(0, Math.ceil(ms / (24 * 60 * 60 * 1000)));
  if (days > 365) {
    const opens = new Date(target).toLocaleDateString("en-GB", { month: "long", day: "numeric", year: "numeric" });
    return `Opens on ${opens}`;
  }
  if (days > 1) return `Unlocks in ${days} days`;
  if (days === 1) return "Unlocks tomorrow";
  return "Unlocks soon...";
}

function formatUnlockDate(target: string): string {
  return new Date(target).toLocaleDateString("en-GB", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export default function LettersSection() {
  const { authed } = useIsAuthed();
  const { data: letters = [], isLoading } = useLetters(true);
  const [openLetter, setOpenLetter] = useState<Letter | null>(null);
  const [sealed, setSealed] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  // Refresh the countdown every minute so capsules unlock themselves.
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 60 * 1000);
    return () => window.clearInterval(t);
  }, []);

  const publicLetters = authed ? letters : letters.filter((l) => !l.isPrivate);

  const openEnvelope = (l: Letter) => {
    if (isLocked(l, authed, now)) {
      sound.crinkle();
      return; // still sealed — the countdown says when it opens
    }
    setSealed(true);
    setOpenLetter(l);
    sound.crinkle();
    setTimeout(() => {
      setSealed(false);
      sound.pageTurn();
    }, 550);
  };

  return (
    <div>
      <header className="mb-8 text-center">
        <p className="font-handwriting text-2xl text-rosegold">sealed with love, kept with care</p>
        <h2 className="font-serif-display text-3xl font-semibold text-ink sm:text-4xl">Letters to Myself</h2>
      </header>

      {isLoading ? (
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-48 animate-pulse rounded-2xl bg-sheet/60" />
          ))}
        </div>
      ) : publicLetters.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-5xl">💌</p>
          <p className="mt-4 font-handwriting text-2xl text-mut">No letters yet. The first one is always the hardest to write.</p>
        </div>
      ) : (
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {publicLetters.map((l, i) => {
            const locked = isLocked(l, authed, now);
            return (
              <button
                key={l.id}
                onClick={() => openEnvelope(l)}
                className="group relative focus:outline-none"
                aria-label={locked ? `Sealed letter, ${formatCountdown(l.unlockAt!, now)}` : `Open letter: ${l.title}`}
              >
                {/* Envelope */}
                <div
                  className="tilt-card relative mx-auto h-40 w-full max-w-[280px] transition-transform duration-300 group-hover:-translate-y-2"
                  style={{ "--tilt": `${((i * 9) % 5) - 2}deg` } as CSSProperties}
                >
                  {/* envelope body — muted while locked */}
                  <div
                    className={`absolute inset-0 rounded-xl shadow-[0_10px_25px_var(--glass-shadow)] ${
                      locked
                        ? "bg-gradient-to-br from-[#efe3d2] to-[#e2d0b4]"
                        : "bg-gradient-to-br from-blush to-soft"
                    }`}
                  />
                  {/* inner liner visible when "open" */}
                  <div className="absolute inset-x-0 top-0 h-24 overflow-hidden rounded-t-xl">
                    <div className="mx-auto -mt-2 h-32 w-[85%] rotate-180 rounded-b-[50%] bg-paper shadow-inner" style={{ clipPath: "polygon(0 100%, 50% 0, 100% 100%)" }} />
                  </div>
                  {/* flap */}
                  <div
                    className="absolute inset-x-0 top-0 h-24 origin-top transition-transform duration-500"
                    style={{
                      transform: sealed && openLetter?.id === l.id ? "rotateX(160deg)" : "rotateX(0deg)",
                      transformStyle: "preserve-3d",
                      clipPath: "polygon(0 0, 100% 0, 50% 100%)",
                    }}
                  >
                    <div
                      className={`h-full w-full rounded-t-xl ${
                        locked ? "bg-gradient-to-b from-[#e2d0b4] to-[#d3bd97]" : "bg-gradient-to-b from-soft to-[#e8a5bd]"
                      }`}
                    />
                  </div>
                  {/* wax seal — golden for time capsules, rose for the rest */}
                  <div
                    className={`absolute left-1/2 top-[38%] z-10 flex h-10 w-10 -translate-x-1/2 items-center justify-center rounded-full text-sm text-white shadow-md transition-transform duration-300 group-hover:scale-110 ${
                      locked ? "wax-gold relative" : "bg-rosegold"
                    }`}
                  >
                    {locked ? (
                      <Clock className="h-4 w-4" aria-hidden />
                    ) : (
                      l.isPrivate ? <Lock className="h-4 w-4" /> : KIND_EMOJI[l.kind] || "💌"
                    )}
                  </div>
                  {/* address */}
                  <div className="absolute inset-x-4 bottom-4 text-center">
                    <p className="font-handwriting text-xl text-ink">{l.title}</p>
                    <p className="mt-0.5 text-[10px] uppercase tracking-[0.2em] text-mut">
                      {locked ? "time capsule" : l.kind} {l.isPrivate && !locked ? "· private" : ""}
                    </p>
                  </div>
                  {/* countdown ribbon */}
                  {locked && l.unlockAt && (
                    <div className="absolute -bottom-3 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#f7ecd6] px-3 py-1 text-[11px] font-medium text-[#8a6428] shadow-sm ring-1 ring-[#e2d0b4]">
                      ⏳ {formatCountdown(l.unlockAt, now)}
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      <Dialog open={openLetter !== null} onOpenChange={(o) => !o && setOpenLetter(null)}>
        <DialogContent className="pastel-scroll max-h-[90vh] max-w-2xl overflow-y-auto rounded-3xl border-line bg-paper">
          <DialogTitle className="sr-only">Letter</DialogTitle>
          {openLetter && !sealed && (
            <div className="hand-reveal paper-texture -m-6 rounded-3xl p-8 sm:-m-8 sm:p-12">
              <p className="text-center text-xs uppercase tracking-[0.3em] text-rosegold">
                {KIND_EMOJI[openLetter.kind]} {openLetter.kind} letter
              </p>
              <h3 className="mt-2 text-center font-serif-display text-2xl font-bold text-ink sm:text-3xl">{openLetter.title}</h3>
              <div className="mx-auto mt-4 h-px w-24 bg-line" />
              <div className="mt-6">
                <MarkdownProse text={openLetter.body} className="leading-relaxed" />
              </div>
              {openLetter.unlockAt && (
                <p className="mt-4 text-center text-xs italic text-mut">
                  sealed until {formatUnlockDate(openLetter.unlockAt)} ⏳
                </p>
              )}
              <p className="mt-8 text-right font-handwriting text-2xl text-rosegold">— Kamali 💗</p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
