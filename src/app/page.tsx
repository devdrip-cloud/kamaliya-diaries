"use client";

import { useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useSettings } from "@/lib/data-hooks";
import IntroScene from "@/components/diary/IntroScene";
import DiaryApp from "@/components/diary/DiaryApp";
import { DEFAULT_THEME, applyTheme, getStoredTheme, isThemeId } from "@/lib/themes";

export const INTRO_SEEN_KEY = "kd_intro_seen";

export default function KamaliyaDiaries() {
  const [stage, setStage] = useState<"intro" | "main">("intro");
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: 1, refetchOnWindowFocus: false, staleTime: 15 * 1000 },
        },
      })
  );

  // Apply the persisted (or default) theme before first paint of content.
  useEffect(() => {
    applyTheme(getStoredTheme() ?? DEFAULT_THEME);
    // Visitors who have already seen the cinematic intro skip straight in.
    const raf = requestAnimationFrame(() => {
      try {
        if (localStorage.getItem(INTRO_SEEN_KEY) === "1") setStage("main");
      } catch {
        /* storage unavailable — show the intro */
      }
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <SettingsThemeSync />
      {stage === "intro" ? (
        <IntroGate onOpened={() => setStage("main")} />
      ) : (
        <DiaryApp onReplayIntro={() => setStage("intro")} />
      )}
    </QueryClientProvider>
  );
}

/** Adopts the owner's chosen theme unless the visitor has a personal override. */
function SettingsThemeSync() {
  const { data: settings } = useSettings();
  useEffect(() => {
    if (settings?.theme && isThemeId(settings.theme) && !getStoredTheme()) {
      applyTheme(settings.theme);
    }
  }, [settings?.theme]);
  return null;
}

/** Intro that loads settings before showing the cinematic entrance. */
function IntroGate({ onOpened }: { onOpened: () => void }) {
  const { data: settings, isLoading } = useSettings();
  if (isLoading) {
    return (
      <div className="dreamy-bg flex min-h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <span className="text-4xl" aria-hidden>🦋</span>
          <p className="font-handwriting text-xl text-rosegold">opening my little world...</p>
        </div>
      </div>
    );
  }
  return <IntroScene settings={settings} onOpened={onOpened} />;
}
