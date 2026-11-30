"use client";

import type { CSSProperties } from "react";
import Image from "next/image";
import { Instagram, Heart } from "lucide-react";
import { useSettings } from "@/lib/data-hooks";

export default function AboutSection() {
  const { data: settings } = useSettings();
  const about = settings?.aboutText || "Hi, I'm Kamali 🦋";
  const photo = settings?.profileImage;

  return (
    <div>
      <header className="mb-10 text-center">
        <p className="font-handwriting text-2xl text-rosegold">the girl behind the diary</p>
        <h2 className="font-serif-display text-3xl font-semibold text-ink sm:text-4xl">About Me</h2>
      </header>

      <div className="mx-auto flex max-w-3xl flex-col items-center gap-10 md:flex-row md:items-start">
        {/* Portrait */}
        <div className="tilt-card polaroid shrink-0" style={{ "--tilt": "-3deg", maxWidth: 260 } as CSSProperties}>
          {photo ? (
            <Image src={photo} alt="Kamali" width={400} height={480} className="h-72 w-full rounded-sm object-cover" />
          ) : (
            <div className="flex h-72 w-full items-center justify-center rounded-sm bg-gradient-to-br from-blush to-lav text-6xl">
              🦋
            </div>
          )}
          <p className="pt-2 text-center font-handwriting text-xl text-ink">this is me 🦋</p>
        </div>

        {/* Bio */}
        <div className="flex-1">
          <div className="paper-texture rounded-3xl border border-line p-6 shadow-[0_8px_24px_rgba(200,154,154,0.15)] sm:p-8">
            <p className="diary-prose whitespace-pre-line text-xl leading-relaxed text-ink-body">{about}</p>
            <div className="mt-6 flex items-center gap-2 border-t border-line pt-4">
              <Heart className="h-4 w-4 fill-brand text-brand" />
              <span className="font-serif-display italic text-rosegold">
                {settings?.brandPhrase || "Loving the way I am 💗"}
              </span>
              <a
                href="https://instagram.com/kamaliya.diaries_"
                target="_blank"
                rel="noopener noreferrer"
                className="ml-auto flex items-center gap-1.5 rounded-full bg-blush px-3 py-1.5 text-xs font-medium text-ink transition hover:bg-soft"
              >
                <Instagram className="h-3.5 w-3.5" /> kamaliya.diaries_
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
