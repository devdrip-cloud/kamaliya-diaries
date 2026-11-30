"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useGuestbook } from "@/lib/data-hooks";
import { GUESTBOOK_FLOWERS } from "@/lib/client-types";
import { sound } from "@/lib/sound";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export default function GuestbookSection() {
  const { data: messages = [], isLoading, refetch } = useGuestbook();
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [flower, setFlower] = useState<string>(GUESTBOOK_FLOWERS[0]);
  const [busy, setBusy] = useState(false);
  const [thanks, setThanks] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/guestbook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, message, flower }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error || "Something went wrong");
      }
      setName("");
      setMessage("");
      setFlower(GUESTBOOK_FLOWERS[0]);
      setThanks(true);
      sound.chime();
      await refetch();
      window.setTimeout(() => setThanks(false), 3500);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <header className="mb-8 text-center">
        <p className="font-handwriting text-2xl text-rosegold">leave a little warmth behind</p>
        <h2 className="font-serif-display text-3xl font-semibold text-ink sm:text-4xl">Send a Warm Petal</h2>
        <p className="mx-auto mt-2 max-w-md diary-prose text-mut">
          Say hello, leave an uplifting note or gift a virtual flower — Kamali reads every single one 🌸
        </p>
      </header>

      {/* Compose */}
      <div className="glass-card mx-auto mb-10 max-w-xl rounded-3xl p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="font-cormorant text-lg text-ink">Gift a flower:</span>
          {GUESTBOOK_FLOWERS.map((f) => (
            <button
              key={f}
              onClick={() => {
                setFlower(f);
                sound.chime();
              }}
              className={`h-11 w-11 rounded-full text-xl transition ${
                flower === f ? "scale-110 bg-blush shadow-[0_4px_14px_var(--glass-shadow)]" : "bg-sheet/60 hover:bg-blush/60"
              }`}
              aria-label={`Choose flower ${f}`}
              aria-pressed={flower === f}
            >
              {f}
            </button>
          ))}
        </div>
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name or nickname"
          maxLength={60}
          className="mb-3 rounded-2xl border-line bg-sheet text-ink placeholder:text-mut/60 focus-visible:ring-brand"
          aria-label="Your name"
        />
        <Textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Write something warm... (keep it kind & short)"
          maxLength={500}
          rows={3}
          className="mb-3 resize-none rounded-2xl border-line bg-sheet text-ink placeholder:text-mut/60 focus-visible:ring-brand"
          aria-label="Your message"
        />
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-mut">{message.length}/500</span>
          <Button
            onClick={submit}
            disabled={busy || !name.trim() || !message.trim()}
            className="rounded-full bg-brand px-6 text-on-brand hover:bg-brand-deep"
          >
            {busy ? "Sending..." : "Send a petal 🌸"}
          </Button>
        </div>
        {error && <p className="mt-3 text-center text-sm text-destructive">{error}</p>}
        {thanks && (
          <p className="hand-reveal mt-3 text-center font-handwriting text-xl text-rosegold">
            your petal landed in Kamali&apos;s garden — thank you! 🌷
          </p>
        )}
      </div>

      {/* Wall of petals */}
      {isLoading ? (
        <div className="mx-auto grid max-w-4xl gap-4 sm:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-sheet/60" />
          ))}
        </div>
      ) : messages.length === 0 ? (
        <div className="py-12 text-center">
          <p className="text-5xl">🌱</p>
          <p className="mt-4 font-handwriting text-2xl text-mut">The garden is waiting for its very first petal.</p>
        </div>
      ) : (
        <div className="mx-auto grid max-w-4xl gap-4 sm:grid-cols-2">
          {messages.map((m, i) => (
            <figure
              key={m.id}
              className={`paper-texture rounded-2xl border border-line p-5 shadow-[0_6px_18px_var(--glass-shadow)] ${
                i % 2 === 0 ? "sm:-rotate-[0.6deg]" : "sm:rotate-[0.6deg]"
              }`}
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="text-2xl" aria-hidden>{m.flower}</span>
                <time className="text-[11px] uppercase tracking-widest text-mut">{formatDate(m.createdAt)}</time>
              </div>
              <blockquote className="diary-prose text-lg leading-relaxed text-ink-body">{m.message}</blockquote>
              <figcaption className="mt-3 font-handwriting text-lg text-rosegold">— {m.name}</figcaption>
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}
