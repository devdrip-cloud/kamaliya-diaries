"use client";

import { useMemo } from "react";

/** CSS-only floating butterflies used as ambient decoration / 2D fallback. */
export function CssButterflies({ count = 6 }: { count?: number }) {
  const butterflies = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        top: 10 + ((i * 37) % 75),
        left: -5 + i * 4,
        duration: 16 + (i % 4) * 5,
        delay: (i * 3.5) % 12,
        scale: 0.7 + ((i % 3) * 0.25),
        hue: ["#ec9dbf", "#dcb6e0", "#f3bfd2", "#c9b8e8"][i % 4],
      })),
    [count]
  );
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {butterflies.map((b, i) => (
        <div
          key={i}
          className="css-butterfly"
          style={{
            top: `${b.top}%`,
            left: `${b.left}%`,
            animationDuration: `${b.duration}s`,
            animationDelay: `${b.delay}s`,
            transform: `scale(${b.scale})`,
          }}
        >
          <div className="wing" style={{ background: `radial-gradient(circle at 30% 30%, #ffffff55, ${b.hue})` }} />
          <div className="wing right" style={{ background: `radial-gradient(circle at 30% 30%, #ffffff55, ${b.hue})` }} />
        </div>
      ))}
    </div>
  );
}

/** Soft twinkling particles. */
export function SparkleField({ count = 24 }: { count?: number }) {
  const sparkles = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        top: (i * 53) % 100,
        left: (i * 29 + 7) % 100,
        size: 3 + ((i * 7) % 4),
        duration: 2.5 + ((i * 13) % 30) / 10,
        delay: (i * 0.7) % 4,
      })),
    [count]
  );
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {sparkles.map((s, i) => (
        <span
          key={i}
          className="absolute rounded-full bg-[#e9b9cd]"
          style={{
            top: `${s.top}%`,
            left: `${s.left}%`,
            width: s.size,
            height: s.size,
            animation: `twinkle ${s.duration}s ease-in-out ${s.delay}s infinite`,
          }}
        />
      ))}
    </div>
  );
}

/** Pure-CSS 3D-ish diary used when WebGL is unavailable. */
export function CssDiary({ open, onOpen }: { open: boolean; onOpen?: () => void }) {
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Open the diary"
      onClick={() => !open && onOpen?.()}
      onKeyDown={(e) => e.key === "Enter" && !open && onOpen?.()}
      className="relative mx-auto cursor-pointer select-none"
      style={{ perspective: "1200px", width: 240, height: 300 }}
    >
      <div className="float-soft relative h-full w-full" style={{ transformStyle: "preserve-3d" }}>
        {/* page block */}
        <div className="absolute inset-2 rounded-r-lg rounded-l-md bg-[#fffdf8] shadow-[0_20px_50px_rgba(200,154,154,0.35)]" />
        {/* cover */}
        <div
          className="absolute inset-0 rounded-r-xl rounded-l-lg bg-gradient-to-br from-[#f3bfd2] to-[#e8a5bd] shadow-[0_20px_50px_rgba(200,154,154,0.45)]"
          style={{
            transformStyle: "preserve-3d",
            transformOrigin: "left center",
            transform: open ? "rotateY(-150deg)" : "rotateY(0deg)",
            transition: "transform 1.6s cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          <div className="absolute inset-3 rounded-lg border-2 border-white/50" />
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
            <span className="text-3xl">🦋</span>
            <p className="font-serif-display text-lg text-[#493344]">Kamaliya</p>
            <p className="font-serif-display text-lg text-[#493344]">Diaries</p>
            <span className="text-xs text-[#8a6f7d]">✿</span>
          </div>
        </div>
        {/* ribbon */}
        <div className="absolute left-1/2 top-0 h-[110%] w-2 -translate-x-1/2 rounded bg-[#c89a9a]" />
      </div>
    </div>
  );
}
