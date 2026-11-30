"use client";

import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  DiaryEntry,
  Memory,
  Moment,
  GalleryImage,
  Letter,
  Song,
  SiteSettings,
  Stats,
  GuestbookMessage,
} from "./client-types";

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.json();
}

export function useSettings() {
  return useQuery({
    queryKey: ["settings"],
    queryFn: () => fetchJson<SiteSettings>("/api/settings"),
    staleTime: 30 * 1000,
  });
}

export function useEntries() {
  return useQuery({
    queryKey: ["entries"],
    queryFn: () => fetchJson<DiaryEntry[]>("/api/entries"),
  });
}

export function useMemories() {
  return useQuery({
    queryKey: ["memories"],
    queryFn: () => fetchJson<Memory[]>("/api/memories"),
  });
}

export function useMoments() {
  return useQuery({
    queryKey: ["moments"],
    queryFn: () => fetchJson<Moment[]>("/api/moments"),
  });
}

export function useGallery() {
  return useQuery({
    queryKey: ["gallery"],
    queryFn: () => fetchJson<GalleryImage[]>("/api/gallery"),
  });
}

export function useLetters(enabled: boolean) {
  return useQuery({
    queryKey: ["letters", enabled],
    queryFn: () => fetchJson<Letter[]>("/api/letters"),
    enabled,
  });
}

export function useSongs() {
  return useQuery({
    queryKey: ["songs"],
    queryFn: () => fetchJson<Song[]>("/api/songs"),
  });
}

export function useStats(enabled: boolean) {
  return useQuery({
    queryKey: ["stats"],
    queryFn: () => fetchJson<Stats>("/api/stats"),
    enabled,
  });
}

/** Public guestbook — approved messages only (server-side filtered). */
export function useGuestbook(enabled = true) {
  return useQuery({
    queryKey: ["guestbook"],
    queryFn: () => fetchJson<GuestbookMessage[]>("/api/guestbook"),
    enabled,
  });
}

/** All guestbook messages incl. pending/unapproved — admin only. */
export function useGuestbookAdmin(enabled: boolean) {
  return useQuery({
    queryKey: ["guestbook", "admin"],
    queryFn: () => fetchJson<GuestbookMessage[]>("/api/guestbook?all=1"),
    enabled,
  });
}

/** Invalidate all content queries (used after admin edits). */
export function useRefreshAll() {
  const qc = useQueryClient();
  return () => {
    ["entries", "memories", "moments", "gallery", "letters", "songs", "settings", "stats", "guestbook"].forEach(
      (k) => qc.invalidateQueries({ queryKey: [k] })
    );
  };
}

/** Track whether the current visitor is authenticated as owner. */
export function useIsAuthed() {
  const q = useQuery({
    queryKey: ["auth-me"],
    queryFn: () => fetchJson<{ authed: boolean }>("/api/auth/me"),
    staleTime: 60 * 1000,
  });
  return { authed: q.data?.authed ?? false, refetch: q.refetch, isLoading: q.isLoading };
}

/** Pause animations / polling when the tab is hidden. */
export function usePageVisible(callback?: (visible: boolean) => void) {
  useEffect(() => {
    const handler = () => callback?.(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", handler);
    return () => document.removeEventListener("visibilitychange", handler);
  }, [callback]);
}
