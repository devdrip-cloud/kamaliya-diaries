"use client";

import { useEffect, useMemo, useState } from "react";
import { BookHeart, Images, Sparkles, Mail, Music, UserRound, ScrollText, Volume2, VolumeX, Lock, Music2 } from "lucide-react";
import { useSettings, useIsAuthed, useRefreshAll } from "@/lib/data-hooks";
import { sound } from "@/lib/sound";
import { CssButterflies, SparkleField } from "./Ambient2D";
import AdminDashboard from "./AdminDashboard";
import DiarySection from "./sections/DiarySection";
import MemoriesSection from "./sections/MemoriesSection";
import MomentsSection from "./sections/MomentsSection";
import GallerySection from "./sections/GallerySection";
import LettersSection from "./sections/LettersSection";
import PlaylistSection from "./sections/PlaylistSection";
import AboutSection from "./sections/AboutSection";

const ALL_SECTIONS = [
  { key: "diary", label: "My Diary", icon: BookHeart },
  { key: "memories", label: "My Memories", icon: Images },
  { key: "moments", label: "Little Moments", icon: Sparkles },
  { key: "gallery", label: "My Gallery", icon: Images },
  { key: "letters", label: "Letters to Myself", icon: Mail },
  { key: "playlist", label: "My Playlist", icon: Music },
  { key: "about", label: "About Me", icon: UserRound },
] as const;

type SectionKey = (typeof ALL_SECTIONS)[number]["key"];

export default function DiaryApp() {
  const { data: settings } = useSettings();
  const { authed } = useIsAuthed();
  const refreshAll = useRefreshAll();
  const [active, setActive] = useState<SectionKey>("diary");
  const [adminOpen, setAdminOpen] = useState(false);
  const [sfxOn, setSfxOn] = useState(true);
  const [musicOn, setMusicOn] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setSfxOn(localStorage.getItem("kd_sfx") !== "off");
      setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches || localStorage.getItem("kd_motion") === "off");
    }, 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    sound.effectsEnabled = sfxOn;
    localStorage.setItem("kd_sfx", sfxOn ? "on" : "off");
  }, [sfxOn]);

  const toggleMusic = () => {
    const next = !musicOn;
    setMusicOn(next);
    sound.setAmbient(next);
    localStorage.setItem("kd_music", next ? "on" : "off");
  };

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2600);
  };

  const sectionsConfig = useMemo<Record<string, boolean>>(() => {
    try {
      return JSON.parse(settings?.sectionsConfig || "{}") as Record<string, boolean>;
    } catch {
      return {};
    }
  }, [settings?.sectionsConfig]);

  const visibleSections = ALL_SECTIONS.filter((s) => sectionsConfig[s.key] !== false);

  const renderSection = () => {
    switch (active) {
      case "diary":
        return <DiarySection />;
      case "memories":
        return <MemoriesSection />;
      case "moments":
        return <MomentsSection />;
      case "gallery":
        return <GallerySection />;
      case "letters":
        return <LettersSection />;
      case "playlist":
        return <PlaylistSection />;
      case "about":
        return <AboutSection />;
      default:
        return <DiarySection />;
    }
  };

  return (
    <div className={`dreamy-bg flex min-h-screen flex-col ${reduced ? "reduced-motion" : ""}`}>
      {/* ambient decorations */}
      <div className="pointer-events-none fixed inset-0 z-0">
        {!reduced && <CssButterflies count={3} />}
        {!reduced && <SparkleField count={16} />}
      </div>

      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-white/40 bg-[#fff8f0]/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <button onClick={() => setActive("diary")} className="flex shrink-0 items-center gap-2" aria-label="Kamaliya Diaries home">
            <span className="text-2xl" aria-hidden>🦋</span>
            <span className="font-serif-display text-lg font-bold text-[#493344] sm:text-xl">Kamaliya Diaries</span>
          </button>

          {/* Desktop nav */}
          <nav className="ml-4 hidden flex-1 items-center gap-1 lg:flex" aria-label="Diary sections">
            {visibleSections.map((s) => (
              <button
                key={s.key}
                onClick={() => {
                  setActive(s.key);
                  sound.pageTurn();
                }}
                className={`rounded-full px-3 py-1.5 text-sm font-medium transition ${
                  active === s.key ? "bg-[#d98ca6] text-white shadow-sm" : "text-[#6b5462] hover:bg-[#f8dce8]"
                }`}
                aria-current={active === s.key ? "page" : undefined}
              >
                {s.label}
              </button>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-1">
            <button
              onClick={toggleMusic}
              className={`rounded-full p-2.5 transition ${musicOn ? "bg-[#e7ddf8] text-[#493344]" : "text-[#8a6f7d] hover:bg-[#f8dce8]"}`}
              aria-label={musicOn ? "Turn ambient music off" : "Turn ambient music on"}
              title={musicOn ? "Ambient music on" : "Ambient music off"}
            >
              <Music2 className="h-4 w-4" />
            </button>
            <button
              onClick={() => setSfxOn(!sfxOn)}
              className="rounded-full p-2.5 text-[#8a6f7d] transition hover:bg-[#f8dce8]"
              aria-label={sfxOn ? "Mute sound effects" : "Unmute sound effects"}
              title={sfxOn ? "Sound effects on" : "Sound effects off"}
            >
              {sfxOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
            <button
              onClick={() => setAdminOpen(true)}
              className={`rounded-full p-2.5 transition ${authed ? "bg-[#d98ca6] text-white" : "text-[#8a6f7d] hover:bg-[#f8dce8]"}`}
              aria-label="Owner login"
              title="Owner's desk"
            >
              <Lock className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Mobile nav */}
        <nav className="overflow-x-auto px-3 pb-2 lg:hidden" aria-label="Diary sections">
          <div className="flex gap-1.5">
            {visibleSections.map((s) => (
              <button
                key={s.key}
                onClick={() => {
                  setActive(s.key);
                  sound.pageTurn();
                }}
                className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  active === s.key ? "bg-[#d98ca6] text-white shadow-sm" : "bg-white/70 text-[#6b5462]"
                }`}
                aria-current={active === s.key ? "page" : undefined}
              >
                <s.icon className="h-3.5 w-3.5" />
                {s.label}
              </button>
            ))}
          </div>
        </nav>
      </header>

      {/* Main content */}
      <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        <div key={active} className="page-turn-enter">
          {renderSection()}
        </div>
      </main>

      {/* Sticky footer */}
      <footer className="relative z-10 mt-auto border-t border-white/40 bg-[#fff8f0]/80 pb-[env(safe-area-inset-bottom)] backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-1 px-4 py-4 text-center sm:flex-row sm:justify-between sm:text-left">
          <p className="font-handwriting text-lg text-[#c89a9a]">{settings?.brandPhrase || "Loving the way I am 💗"}</p>
          <p className="flex items-center gap-1 text-xs text-[#8a6f7d]">
            <ScrollText className="h-3 w-3" /> Kamaliya Diaries — a little world full of memories, dreams and feelings 🦋
          </p>
        </div>
      </footer>

      {/* Admin */}
      <AdminDashboard open={adminOpen} onClose={() => setAdminOpen(false)} onAuthChange={refreshAll} />

      {/* floating toast */}
      {toastMsg && (
        <div className="fixed left-1/2 top-20 z-[999] -translate-x-1/2 rounded-full bg-white/95 px-5 py-2.5 text-sm text-[#493344] shadow-xl">
          {toastMsg}
        </div>
      )}
    </div>
  );
}
