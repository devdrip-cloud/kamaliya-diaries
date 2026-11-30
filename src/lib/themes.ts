"use client";

export type ThemeId = "blush" | "matcha" | "lavender" | "starlit";

export interface ThemeDef {
  id: ThemeId;
  label: string;
  emoji: string;
  hint: string;
}

export const THEMES: ThemeDef[] = [
  { id: "blush", label: "Blush & Rose", emoji: "🌸", hint: "soft pink, the original" },
  { id: "matcha", label: "Matcha & Sage", emoji: "🌿", hint: "calm, soothing green" },
  { id: "lavender", label: "Lavender Mist", emoji: "💜", hint: "dreamy purple haze" },
  { id: "starlit", label: "Starlit Night", emoji: "🌙", hint: "deep plum & muted gold" },
];

export const DEFAULT_THEME: ThemeId = "blush";
const STORE_KEY = "kd_theme";

export function isThemeId(v: unknown): v is ThemeId {
  return typeof v === "string" && THEMES.some((t) => t.id === v);
}

export function getStoredTheme(): ThemeId | null {
  if (typeof window === "undefined") return null;
  try {
    const v = localStorage.getItem(STORE_KEY);
    return isThemeId(v) ? v : null;
  } catch {
    return null;
  }
}

export function storeTheme(theme: ThemeId): void {
  try {
    localStorage.setItem(STORE_KEY, theme);
  } catch {
    /* private mode — ignore */
  }
}

/** Applies the theme to <html data-theme="...">. */
export function applyTheme(theme: ThemeId): void {
  if (typeof document === "undefined") return;
  document.documentElement.setAttribute("data-theme", theme);
}
