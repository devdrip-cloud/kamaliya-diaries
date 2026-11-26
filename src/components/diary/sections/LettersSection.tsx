"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Lock } from "lucide-react";
import { useLetters, useIsAuthed } from "@/lib/data-hooks";
import { LETTER_KINDS, type Letter } from "@/lib/client-types";
import { sound } from "@/lib/sound";

const KIND_EMOJI: Record<string, string> = {
  Future: "🌅",
  Younger: "🧸",
  Reflection: "🌙",
  Unsent: "💌",
  Dreams: "✨",
  Lessons: "📚",
};

export default function LettersSection() {
  const { authed } = useIsAuthed();
  const { data: letters = [], isLoading } = useLetters(true);
  const [openLetter, setOpenLetter] = useState<Letter | null>(null);
  const [sealed, setSealed] = useState(false);

  const publicLetters = authed ? letters : letters.filter((l) => !l.isPrivate);

  const openEnvelope = (l: Letter) => {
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
        <p className="font-handwriting text-2xl text-[#c89a9a]">sealed with love, kept with care</p>
        <h2 className="font-serif-display text-3xl font-semibold text-[#493344] sm:text-4xl">Letters to Myself</h2>
      </header>

      {isLoading ? (
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-48 animate-pulse rounded-2xl bg-white/60" />
          ))}
        </div>
      ) : publicLetters.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-5xl">💌</p>
          <p className="mt-4 font-handwriting text-2xl text-[#8a6f7d]">No letters yet. The first one is always the hardest to write.</p>
        </div>
      ) : (
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {publicLetters.map((l, i) => (
            <button
              key={l.id}
              onClick={() => openEnvelope(l)}
              className="group relative focus:outline-none"
              aria-label={`Open letter: ${l.title}`}
            >
              {/* Envelope */}
              <div
                className="relative mx-auto h-40 w-full max-w-[280px] transition-transform duration-300 group-hover:-translate-y-2 group-hover:rotate-1"
                style={{ transform: `rotate(${(((i * 9) % 5) - 2)}deg)` }}
              >
                {/* envelope body */}
                <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-[#f8dce8] to-[#f3bfd2] shadow-[0_10px_25px_rgba(200,154,154,0.3)]" />
                {/* inner liner visible when "open" */}
                <div className="absolute inset-x-0 top-0 h-24 overflow-hidden rounded-t-xl">
                  <div className="mx-auto -mt-2 h-32 w-[85%] rotate-180 rounded-b-[50%] bg-[#fffdf8] shadow-inner" style={{ clipPath: "polygon(0 100%, 50% 0, 100% 100%)" }} />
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
                  <div className="h-full w-full rounded-t-xl bg-gradient-to-b from-[#f3bfd2] to-[#e8a5bd]" />
                </div>
                {/* wax seal */}
                <div className="absolute left-1/2 top-[38%] z-10 flex h-10 w-10 -translate-x-1/2 items-center justify-center rounded-full bg-[#c89a9a] text-sm text-white shadow-md transition-transform duration-300 group-hover:scale-110">
                  {l.isPrivate ? <Lock className="h-4 w-4" /> : KIND_EMOJI[l.kind] || "💌"}
                </div>
                {/* address */}
                <div className="absolute inset-x-4 bottom-4 text-center">
                  <p className="font-handwriting text-xl text-[#493344]">{l.title}</p>
                  <p className="mt-0.5 text-[10px] uppercase tracking-[0.2em] text-[#8a6f7d]">
                    {l.kind} {l.isPrivate ? "· private" : ""}
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      <Dialog open={openLetter !== null} onOpenChange={(o) => !o && setOpenLetter(null)}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto rounded-3xl border-[#f0d9e3] bg-[#fffdf8] pastel-scroll">
          <DialogTitle className="sr-only">Letter</DialogTitle>
          {openLetter && !sealed && (
            <div className="hand-reveal paper-texture -m-6 rounded-3xl p-8 sm:-m-8 sm:p-12">
              <p className="text-center text-xs uppercase tracking-[0.3em] text-[#c89a9a]">
                {KIND_EMOJI[openLetter.kind]} {openLetter.kind} letter
              </p>
              <h3 className="mt-2 text-center font-serif-display text-2xl font-bold text-[#493344] sm:text-3xl">{openLetter.title}</h3>
              <div className="mx-auto mt-4 h-px w-24 bg-[#f0d9e3]" />
              <p className="mt-6 whitespace-pre-line font-handwriting text-xl leading-relaxed text-[#5d4756]">
                {openLetter.body}
              </p>
              <p className="mt-8 text-right font-handwriting text-2xl text-[#c89a9a]">— Kamali 💗</p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
