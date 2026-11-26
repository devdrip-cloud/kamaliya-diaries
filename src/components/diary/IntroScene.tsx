"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { sound } from "@/lib/sound";
import { CssButterflies, SparkleField, CssDiary } from "./Ambient2D";
import type { SiteSettings } from "@/lib/client-types";

const DiaryScene3D = dynamic(() => import("./DiaryScene3D"), {
  ssr: false,
  loading: () => null,
});

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return !!(canvas.getContext("webgl") || canvas.getContext("experimental-webgl"));
  } catch {
    return false;
  }
}

export default function IntroScene({
  settings,
  onOpened,
}: {
  settings: SiteSettings | undefined;
  onOpened: () => void;
}) {
  const [mounted, setMounted] = useState(false);
  const [phase, setPhase] = useState<"arriving" | "ready" | "opening">("arriving");
  const [webgl, setWebgl] = useState(true);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setMounted(true);
      setWebgl(hasWebGL());
      setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
      setPhase("ready");
    }, 1400);
    return () => clearTimeout(t);
  }, []);

  const handleOpen = () => {
    if (phase === "opening") return;
    setPhase("opening");
    sound.chime();
    sound.pageTurn();
    // second page-turn as the loose pages flip mid-animation
    window.setTimeout(() => sound.pageTurn(), 950);
    window.setTimeout(() => onOpened(), 2600);
  };

  const butterflyCount = useMemo(() => (mounted && window.innerWidth < 768 ? 3 : 6), [mounted]);
  const welcome = settings?.welcomeTitle || "Welcome to Kamaliya's Little World";
  const phrase = settings?.brandPhrase || "Loving the way I am 💗";

  return (
    <div className="dreamy-bg relative flex min-h-screen flex-col items-center justify-center overflow-hidden">
      {mounted && webgl && (
        <div className="absolute inset-0">
          <DiaryScene3D
            open={phase === "opening"}
            butterflyCount={butterflyCount}
            onDiaryClick={handleOpen}
            onFlowerClick={(msg) => {
              sound.chime();
              toastMessage(msg);
            }}
            reducedMotion={reduced}
          />
        </div>
      )}
      {mounted && !webgl && (
        <div className="relative z-10 mb-8">
          <CssDiary open={phase === "opening"} onOpen={handleOpen} />
        </div>
      )}
      <CssButterflies count={mounted && window.innerWidth < 768 ? 3 : 5} />
      <SparkleField count={20} />

      {/* Overlay text — positioned top so it never covers the 3D diary */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-col items-center px-4 pt-10 text-center sm:pt-14">
        <AnimatePresence>
          {phase !== "arriving" && (
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1.1, ease: "easeOut" }}
            >
              <h1 className="font-serif-display text-3xl font-semibold text-[#493344] sm:text-4xl md:text-5xl">
                {welcome}
              </h1>
              <p className="mt-3 font-handwriting text-xl text-[#c89a9a] sm:text-2xl">{phrase}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Controls at bottom */}
      <div className="pointer-events-auto absolute inset-x-0 bottom-10 z-10 flex flex-col items-center gap-4 px-4">
        <AnimatePresence>
          {phase === "ready" && (
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.7, ease: "easeOut" }}
              className="flex flex-col items-center gap-4"
            >
              <Button
                onClick={handleOpen}
                size="lg"
                className="pointer-events-auto h-12 rounded-full bg-[#d98ca6] px-8 text-base font-medium text-white shadow-[0_10px_30px_rgba(217,140,166,0.5)] transition-transform hover:scale-105 hover:bg-[#c97a94] focus-visible:ring-[#d98ca6]"
              >
                Open My Diary 🦋
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
        <button
          onClick={onOpened}
          className="pointer-events-auto text-xs font-medium uppercase tracking-widest text-[#8a6f7d]/70 underline-offset-4 transition hover:text-[#c89a9a] hover:underline"
        >
          Skip intro
        </button>
      </div>

      {/* soft vignette */}
      <div className="pointer-events-none absolute inset-0 z-[5] bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(248,220,232,0.35)_100%)]" />
    </div>
  );
}

/* tiny floating message bubble (kept local, non-blocking) */
function toastMessage(msg: string) {
  const el = document.createElement("div");
  el.textContent = msg;
  el.className =
    "fixed left-1/2 top-16 z-[999] -translate-x-1/2 rounded-full bg-white/90 px-5 py-2.5 text-sm text-[#493344] shadow-lg backdrop-blur";
  document.body.appendChild(el);
  setTimeout(() => {
    el.style.transition = "opacity 0.6s";
    el.style.opacity = "0";
    setTimeout(() => el.remove(), 700);
  }, 2200);
}
