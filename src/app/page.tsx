"use client";

import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useSettings } from "@/lib/data-hooks";
import IntroScene from "@/components/diary/IntroScene";
import DiaryApp from "@/components/diary/DiaryApp";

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

  return (
    <QueryClientProvider client={queryClient}>
      {stage === "intro" ? <IntroGate onOpened={() => setStage("main")} /> : <DiaryApp />}
    </QueryClientProvider>
  );
}

/** Intro that loads settings before showing the cinematic entrance. */
function IntroGate({ onOpened }: { onOpened: () => void }) {
  const { data: settings, isLoading } = useSettings();
  if (isLoading) {
    return (
      <div className="dreamy-bg flex min-h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <span className="text-4xl" aria-hidden>🦋</span>
          <p className="font-handwriting text-xl text-[#c89a9a]">opening my little world...</p>
        </div>
      </div>
    );
  }
  return <IntroScene settings={settings} onOpened={onOpened} />;
}
