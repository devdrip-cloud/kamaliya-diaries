"use client";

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
        <p className="font-handwriting text-2xl text-[#c89a9a]">the girl behind the diary</p>
        <h2 className="font-serif-display text-3xl font-semibold text-[#493344] sm:text-4xl">About Me</h2>
      </header>

      <div className="mx-auto flex max-w-3xl flex-col items-center gap-10 md:flex-row md:items-start">
        {/* Portrait */}
        <div className="polaroid shrink-0 rotate-[-3deg]" style={{ maxWidth: 260 }}>
          {photo ? (
            <Image src={photo} alt="Kamali" width={400} height={480} className="h-72 w-full rounded-sm object-cover" />
          ) : (
            <div className="flex h-72 w-full items-center justify-center rounded-sm bg-gradient-to-br from-[#f8dce8] to-[#e7ddf8] text-6xl">
              🦋
            </div>
          )}
          <p className="pt-2 text-center font-handwriting text-xl text-[#493344]">this is me 🦋</p>
        </div>

        {/* Bio */}
        <div className="flex-1">
          <div className="paper-texture rounded-3xl border border-[#f0d9e3] p-6 shadow-[0_8px_24px_rgba(200,154,154,0.15)] sm:p-8">
            <p className="whitespace-pre-line font-handwriting text-2xl leading-relaxed text-[#5d4756]">{about}</p>
            <div className="mt-6 flex items-center gap-2 border-t border-[#f0d9e3] pt-4">
              <Heart className="h-4 w-4 fill-[#d98ca6] text-[#d98ca6]" />
              <span className="font-serif-display italic text-[#c89a9a]">
                {settings?.brandPhrase || "Loving the way I am 💗"}
              </span>
              <a
                href="https://instagram.com/kamaliya.diaries_"
                target="_blank"
                rel="noopener noreferrer"
                className="ml-auto flex items-center gap-1.5 rounded-full bg-[#f8dce8] px-3 py-1.5 text-xs font-medium text-[#493344] transition hover:bg-[#f3bfd2]"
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
