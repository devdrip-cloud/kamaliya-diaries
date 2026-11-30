"use client";

import { useEffect, useState } from "react";
import { Check, Palette } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { THEMES, type ThemeId, applyTheme, getStoredTheme, storeTheme } from "@/lib/themes";

export default function ThemeToggle({ className = "" }: { className?: string }) {
  const [theme, setTheme] = useState<ThemeId>("blush");

  // Sync with the applied theme on mount (it may come from storage or settings).
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const current = document.documentElement.getAttribute("data-theme");
      if (current) setTheme(current as ThemeId);
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  const pick = (id: ThemeId) => {
    setTheme(id);
    storeTheme(id);
    applyTheme(id);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className={`rounded-full p-2.5 text-mut transition hover:bg-blush ${className}`}
          aria-label="Change theme"
          title="Change theme"
        >
          <Palette className="h-4 w-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="rounded-2xl border-line bg-sheet">
        <DropdownMenuLabel className="font-cormorant text-base text-ink">Pick a mood 🦋</DropdownMenuLabel>
        {THEMES.map((t) => (
          <DropdownMenuItem
            key={t.id}
            onClick={() => pick(t.id)}
            className={`gap-2.5 rounded-xl ${theme === t.id ? "bg-blush" : ""}`}
          >
            <span aria-hidden className="text-base">{t.emoji}</span>
            <span className="flex flex-col">
              <span className="text-sm font-medium text-ink">{t.label}</span>
              <span className="text-[11px] text-mut">{t.hint}</span>
            </span>
            {theme === t.id && <Check className="ml-auto h-4 w-4 text-brand" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
