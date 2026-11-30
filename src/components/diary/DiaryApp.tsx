"use client";

import { useEffect, useMemo, useState } from "react";
import { BookHeart, Images, Sparkles, Mail, Music, UserRound, ScrollText, Volume2, VolumeX, Lock, Music2, PenLine, Camera, RotateCcw, Flower2 } from "lucide-react";
import { useSettings, useIsAuthed, useRefreshAll } from "@/lib/data-hooks";
import { sound } from "@/lib/sound";
import { CssButterflies, SparkleField } from "./Ambient2D";
import ThemeToggle from "./ThemeToggle";
import AdminDashboard from "./AdminDashboard";
import DiarySection from "./sections/DiarySection";
import MemoriesSection from "./sections/MemoriesSection";
import MomentsSection from "./sections/MomentsSection";
import GallerySection from "./sections/GallerySection";
import LettersSection from "./sections/LettersSection";
import PlaylistSection from "./sections/PlaylistSection";
import GuestbookSection from "./sections/GuestbookSection";
import AboutSection from "./sections/AboutSection";
import type { SectionTabId } from "@/lib/client-types";

const ALL_SECTIONS = [
  { key: "diary", label: "My Diary", icon: BookHeart },
  { key: "memories", label: "My Memories", icon: Images },
  { key: "moments", label: "Little Moments", icon: Sparkles },
  { key: "gallery", label: "My Gallery", icon: Images },
  { key: "letters", label: "Letters to Myself", icon: Mail },
  { key: "playlist", label: "My Playlist", icon: Music },
  { key: "guestbook", label: "Warm Petals", icon: Flower2 },
  { key: "about", label: "About Me", icon: UserRound },
] as const;

type SectionKey = (typeof ALL_SECTIONS)[number]["key"];

export default function DiaryApp({ onReplayIntro }: { onReplayIntro?: () => void }) {
  const { data: settings } = useSettings();
  const { authed } = useIsAuthed();
  const refreshAll = useRefreshAll();
  const [active, setActive] = useState<SectionKey>("diary");
  const [adminOpen, setAdminOpen] = useState(false);
  const [adminTab, setAdminTab] = useState<SectionTabId | undefined>(undefined);
  const [adminCreate, setAdminCreate] = useState(false);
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

  /** Quick-create shortcuts from the floating action button. */
  const quickCreate = (tab: SectionTabId, msg: string) => {
    setAdminTab(tab);
    setAdminCreate(true);
    setAdminOpen(true);
    showToast(msg);
    sound.chime();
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
      case "guestbook":
        return <GuestbookSection />;
      case "about":
        return <AboutSection />;
      default:
        return <DiarySection />;
    }
  };

  const replayIntro = () => {
    try {
      localStorage.setItem("kd_intro_seen", "0");
    } catch {
      /* ignore */
    }
    sound.chime();
    onReplayIntro?.();
  };

  return (
    <div className={`dreamy-bg flex min-h-screen flex-col ${reduced ? "reduced-motion" : ""}`}>
      {/* ambient decorations */}
      <div className="pointer-events-none fixed inset-0 z-0">
        {!reduced && <CssButterflies count={3} />}
        {!reduced && <SparkleField count={16} />}
      </div>

      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-white/40 bg-cream/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <button onClick={() => setActive("diary")} className="flex shrink-0 items-center gap-2" aria-label="Kamaliya Diaries home">
            <span className="text-2xl" aria-hidden>🦋</span>
            <span className="font-serif-display text-lg font-bold text-ink sm:text-xl">Kamaliya Diaries</span>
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
                  active === s.key ? "bg-brand text-on-brand shadow-sm" : "text-ink-soft hover:bg-blush"
                }`}
                aria-current={active === s.key ? "page" : undefined}
              >
                {s.label}
              </button>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-1">
            <ThemeToggle />
            <button
              onClick={toggleMusic}
              className={`rounded-full p-2.5 transition ${musicOn ? "bg-lav text-ink" : "text-mut hover:bg-blush"}`}
              aria-label={musicOn ? "Turn ambient music off" : "Turn ambient music on"}
              title={musicOn ? "Ambient music on" : "Ambient music off"}
            >
              <Music2 className="h-4 w-4" />
            </button>
            <button
              onClick={() => setSfxOn(!sfxOn)}
              className="rounded-full p-2.5 text-mut transition hover:bg-blush"
              aria-label={sfxOn ? "Mute sound effects" : "Unmute sound effects"}
              title={sfxOn ? "Sound effects on" : "Sound effects off"}
            >
              {sfxOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
            <button
              onClick={() => {
                setAdminTab(undefined);
                setAdminCreate(false);
                setAdminOpen(true);
              }}
              className={`rounded-full p-2.5 transition ${authed ? "bg-brand text-on-brand" : "text-mut hover:bg-blush"}`}
              aria-label="Owner login"
              title="Owner's desk"
            >
              <Lock className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Mobile nav — edge fade hints horizontal scrolling */}
        <nav className="nav-fade-mask overflow-x-auto px-3 pb-2 lg:hidden" aria-label="Diary sections">
          <div className="flex w-max gap-1.5 pr-8">
            {visibleSections.map((s) => (
              <button
                key={s.key}
                onClick={() => {
                  setActive(s.key);
                  sound.pageTurn();
                }}
                className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  active === s.key ? "bg-brand text-on-brand shadow-sm" : "bg-sheet/70 text-ink-soft"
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
      <footer className="relative z-10 mt-auto border-t border-white/40 bg-cream/80 pb-[env(safe-area-inset-bottom)] backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-1 px-4 py-4 text-center sm:flex-row sm:justify-between sm:text-left">
          <p className="font-handwriting text-lg text-rosegold">{settings?.brandPhrase || "Loving the way I am 💗"}</p>
          <div className="flex flex-col items-center gap-1 sm:flex-row sm:gap-4">
            {onReplayIntro && (
              <button
                onClick={replayIntro}
                className="flex items-center gap-1 text-xs text-mut underline-offset-4 transition hover:text-rosegold hover:underline"
                aria-label="Replay the 3D intro"
              >
                <RotateCcw className="h-3 w-3" /> Replay 3D intro
              </button>
            )}
            <p className="flex items-center gap-1 text-xs text-mut">
              <ScrollText className="h-3 w-3" /> Kamaliya Diaries — a little world full of memories, dreams and feelings 🦋
            </p>
          </div>
        </div>
      </footer>

      {/* Admin quick actions — floating for the owner */}
      {authed && (
        <div className="fixed bottom-5 right-4 z-40 flex flex-col items-end gap-2 sm:bottom-6 sm:right-6">
          <button
            onClick={() => quickCreate("diary", "A fresh page awaits ✍️")}
            className="flex h-11 items-center gap-2 rounded-full bg-brand px-4 text-sm font-medium text-on-brand shadow-[0_8px_24px_var(--glass-shadow)] transition hover:scale-105 hover:bg-brand-deep"
            aria-label="Write a new diary page"
          >
            <PenLine className="h-4 w-4" /> <span aria-hidden>✍️</span> New Page
          </button>
          <button
            onClick={() => quickCreate("memories", "Let's pin a new memory 📸")}
            className="flex h-11 items-center gap-2 rounded-full bg-brand px-4 text-sm font-medium text-on-brand shadow-[0_8px_24px_var(--glass-shadow)] transition hover:scale-105 hover:bg-brand-deep"
            aria-label="Add a new memory"
          >
            <Camera className="h-4 w-4" /> <span aria-hidden>📸</span> Add Memory
          </button>
        </div>
      )}

      {/* Admin */}
      <AdminDashboard
        open={adminOpen}
        onClose={() => {
          setAdminOpen(false);
          setAdminTab(undefined);
          setAdminCreate(false);
        }}
        onAuthChange={refreshAll}
        initialTab={adminTab}
        openCreate={adminCreate}
      />

      {/* floating toast */}
      {toastMsg && (
        <div className="fixed left-1/2 top-20 z-[999] -translate-x-1/2 rounded-full bg-sheet/95 px-5 py-2.5 text-sm text-ink shadow-xl">
          {toastMsg}
        </div>
      )}
    </div>
  );
}
