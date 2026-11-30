"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { ChevronDown, ChevronUp, Pause, Play, SkipBack, SkipForward, Volume2, Youtube } from "lucide-react";
import { useSongs } from "@/lib/data-hooks";
import { type Song } from "@/lib/client-types";
import { sound } from "@/lib/sound";

const LOOP_SECONDS = 96;

function hashString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/** Pull a YouTube video id out of any common URL shape. */
function youtubeId(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname === "youtu.be") return u.pathname.slice(1) || null;
    if (u.hostname.includes("youtube.com")) {
      if (u.pathname.startsWith("/embed/") || u.pathname.startsWith("/shorts/")) {
        return u.pathname.split("/")[2] || null;
      }
      return u.searchParams.get("v");
    }
    return null;
  } catch {
    return null;
  }
}

/** Convert a Spotify track/album/playlist link into an embed URL. */
function spotifyEmbedUrl(url: string): string | null {
  const m = url.match(/open\.spotify\.com\/(track|album|playlist|episode)\/([A-Za-z0-9]+)/);
  return m ? `https://open.spotify.com/embed/${m[1]}/${m[2]}` : null;
}

/** Gentle generative rendition — every song gets its own soft melodic pattern. */
function useMelodyPlayer() {
  const ctxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const timerRef = useRef<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [volume, setVolume] = useState(50);
  const startedAt = useRef(0);
  const currentSong = useRef<string>("");

  useEffect(() => {
    if (gainRef.current && ctxRef.current) {
      gainRef.current.gain.linearRampToValueAtTime((volume / 100) * 0.25, ctxRef.current.currentTime + 0.2);
    }
  }, [volume]);

  function ensureCtx() {
    if (!ctxRef.current) {
      ctxRef.current = new AudioContext();
      gainRef.current = ctxRef.current.createGain();
      gainRef.current.gain.value = (volume / 100) * 0.25;
      gainRef.current.connect(ctxRef.current.destination);
    }
    if (ctxRef.current.state === "suspended") void ctxRef.current.resume();
    return ctxRef.current;
  }

  function stop() {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (gainRef.current && ctxRef.current) {
      gainRef.current.gain.linearRampToValueAtTime(0.0001, ctxRef.current.currentTime + 0.3);
    }
    setPlaying(false);
  }

  function play(song: Song) {
    stop();
    const ctx = ensureCtx();
    const g = gainRef.current!;
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.linearRampToValueAtTime((volume / 100) * 0.25, ctx.currentTime + 0.4);

    // seed a deterministic pentatonic melody from the song title
    const seed = hashString(song.title + song.artist);
    const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
    const notes = Array.from({ length: 16 }, (_, i) => scale[(seed >> (i % 8)) % scale.length]);
    let step = 0;
    const tick = () => {
      const freq = notes[step % notes.length] * (step % 8 === 4 ? 0.75 : 1);
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = step % 3 === 0 ? "triangle" : "sine";
      osc.frequency.value = freq;
      const t = ctx.currentTime;
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.9, t + 0.05);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
      osc.connect(env).connect(g);
      osc.start(t);
      osc.stop(t + 2.4);
      step += 1;
    };
    tick();
    timerRef.current = window.setInterval(tick, 1500);
    startedAt.current = Date.now();
    currentSong.current = song.id;
    setProgress(0);
    setPlaying(true);
    timerRef.current = window.setInterval(() => {
      tick();
      const elapsed = (Date.now() - startedAt.current) / 1000;
      setProgress(Math.min(elapsed / LOOP_SECONDS, 1));
      if (elapsed >= LOOP_SECONDS) play(song);
    }, 3000);
  }

  useEffect(() => () => stop(), []);

  return { playing, progress, volume, setVolume, play, stop };
}

export default function PlaylistSection() {
  const { data: songs = [], isLoading } = useSongs();
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const [embedSongId, setEmbedSongId] = useState<string | null>(null);
  const player = useMelodyPlayer();

  const select = (idx: number) => {
    const song = songs[idx];
    if (!song) return;
    setActiveIdx(idx);
    if (player.playing && activeIdx === idx) {
      player.stop();
      sound.chime();
    } else {
      player.play(song);
      sound.chime();
    }
  };

  const skip = (dir: 1 | -1) => {
    if (activeIdx === null) return;
    const next = (activeIdx + dir + songs.length) % songs.length;
    setActiveIdx(next);
    player.play(songs[next]);
  };

  const toggleEmbed = (song: Song) => {
    player.stop();
    setEmbedSongId((cur) => (cur === song.id ? null : song.id));
    sound.chime();
  };

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  const embed = useMemo(() => {
    const song = songs.find((s) => s.id === embedSongId);
    if (!song) return null;
    if (song.youtubeUrl) {
      const id = youtubeId(song.youtubeUrl);
      if (id) {
        return { song, src: `https://www.youtube-nocookie.com/embed/${id}`, title: `${song.title} — YouTube` };
      }
    }
    if (song.spotifyUrl) {
      const src = spotifyEmbedUrl(song.spotifyUrl);
      if (src) return { song, src, title: `${song.title} — Spotify` };
    }
    return null;
  }, [songs, embedSongId]);

  return (
    <div>
      <header className="mb-8 text-center">
        <p className="font-handwriting text-2xl text-rosegold">songs that sound like my feelings</p>
        <h2 className="font-serif-display text-3xl font-semibold text-ink sm:text-4xl">My Playlist</h2>
      </header>

      {/* Ambient lullaby player bar */}
      {activeIdx !== null && songs[activeIdx] && (
        <div className="glass-card mx-auto mb-8 max-w-2xl rounded-3xl p-5">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-soft to-lav text-2xl">
              {songs[activeIdx].coverUrl ? (
                <Image src={songs[activeIdx].coverUrl!} alt={songs[activeIdx].title} width={56} height={56} className="h-14 w-14 object-cover" />
              ) : (
                "🎵"
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-serif-display text-lg font-semibold text-ink">{songs[activeIdx].title}</p>
              <p className="truncate text-sm text-mut">{songs[activeIdx].artist}</p>
            </div>
            <Button size="icon" variant="ghost" onClick={() => skip(-1)} aria-label="Previous song" className="rounded-full hover:bg-blush">
              <SkipBack className="h-4 w-4" />
            </Button>
            <Button
              size="icon"
              onClick={() => select(activeIdx)}
              aria-label={player.playing ? "Pause" : "Play"}
              className="rounded-full bg-brand text-on-brand hover:bg-brand-deep"
            >
              {player.playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 pl-0.5" />}
            </Button>
            <Button size="icon" variant="ghost" onClick={() => skip(1)} aria-label="Next song" className="rounded-full hover:bg-blush">
              <SkipForward className="h-4 w-4" />
            </Button>
          </div>
          <div className="mt-4 flex items-center gap-3">
            <span className="text-xs tabular-nums text-mut">{formatTime(player.progress * LOOP_SECONDS)}</span>
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
              <div className="h-full rounded-full bg-gradient-to-r from-brand to-rosegold transition-all duration-500" style={{ width: `${player.progress * 100}%` }} />
            </div>
            <span className="text-xs tabular-nums text-mut">{formatTime(LOOP_SECONDS)}</span>
            <div className="hidden items-center gap-2 sm:flex">
              <Volume2 className="h-4 w-4 text-mut" />
              <Slider
                value={[player.volume]}
                max={100}
                step={1}
                onValueChange={(v) => player.setVolume(v[0])}
                className="w-24"
                aria-label="Volume"
              />
            </div>
          </div>
          <p className="mt-3 text-center text-[11px] italic text-rosegold">
            a soft lullaby rendition, hummed by my little music box — press ▶ Listen on any song for the real thing 🎧
          </p>
        </div>
      )}

      {isLoading ? (
        <div className="mx-auto grid max-w-2xl gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-2xl bg-sheet/60" />
          ))}
        </div>
      ) : songs.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-5xl">🎧</p>
          <p className="mt-4 font-handwriting text-2xl text-mut">The playlist is quiet for now.</p>
        </div>
      ) : (
        <div className="mx-auto grid max-w-2xl gap-4">
          {songs.map((s, i) => {
            const hasEmbed = !!(s.youtubeUrl || s.spotifyUrl);
            const embedOpen = embedSongId === s.id;
            return (
              <div key={s.id} className={`rounded-2xl border p-4 transition ${activeIdx === i ? "border-brand bg-sheet shadow-[0_8px_24px_rgba(217,140,166,0.25)]" : "border-line bg-sheet/70 hover:bg-sheet/90"}`}>
                <div className="flex items-center gap-4">
                  <button
                    onClick={() => select(i)}
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blush to-lav text-xl transition group-hover:scale-105"
                    aria-label={`${player.playing && activeIdx === i ? "Pause" : "Play"} ${s.title}`}
                  >
                    {player.playing && activeIdx === i ? <Pause className="h-5 w-5 text-ink" /> : <Play className="h-5 w-5 pl-0.5 text-ink" />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-serif-display font-semibold text-ink">{s.title}</p>
                    <p className="truncate text-sm text-mut">{s.artist}</p>
                    {s.description && <p className="mt-0.5 truncate font-handwriting text-base text-rosegold">{s.description}</p>}
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    {hasEmbed && (
                      <button
                        onClick={() => toggleEmbed(s)}
                        className={`flex h-9 items-center gap-1 rounded-full px-3 text-xs font-medium transition ${
                          embedOpen ? "bg-brand text-on-brand" : "bg-blush text-ink hover:bg-soft"
                        }`}
                        aria-expanded={embedOpen}
                        aria-label={`Listen to ${s.title}`}
                      >
                        <Play className="h-3.5 w-3.5" /> {embedOpen ? "Close" : "Listen"}
                        {embedOpen ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                      </button>
                    )}
                    {s.youtubeUrl && (
                      <a
                        href={s.youtubeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => player.stop()}
                        className="rounded-full p-2 text-mut transition hover:bg-blush hover:text-ink"
                        aria-label={`${s.title} on YouTube`}
                      >
                        <Youtube className="h-5 w-5" />
                      </a>
                    )}
                    {s.spotifyUrl && (
                      <a
                        href={s.spotifyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => player.stop()}
                        className="flex h-9 items-center rounded-full bg-blush px-3 text-xs font-medium text-ink transition hover:bg-soft"
                        aria-label={`${s.title} on Spotify`}
                      >
                        Spotify
                      </a>
                    )}
                  </div>
                </div>
                {/* Real streaming embed */}
                {embedOpen && embed && embed.song.id === s.id && (
                  <div className="mt-4 overflow-hidden rounded-2xl shadow-md">
                    {embed.src.includes("youtube") ? (
                      <div className="aspect-video w-full">
                        <iframe
                          src={`${embed.src}?autoplay=1&rel=0`}
                          title={embed.title}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                          loading="lazy"
                          className="h-full w-full border-0"
                        />
                      </div>
                    ) : (
                      <iframe
                        src={embed.src}
                        title={embed.title}
                        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                        loading="lazy"
                        className="h-[152px] w-full border-0"
                      />
                    )}
                  </div>
                )}
                {embedOpen && !embed && (
                  <p className="mt-3 text-center text-xs italic text-mut">
                    Could not build a player from this link — try the buttons on the right instead.
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
