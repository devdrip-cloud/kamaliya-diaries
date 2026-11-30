"use client";

import { motion } from "framer-motion";
import { useMoments } from "@/lib/data-hooks";
import { useIsCompact } from "@/hooks/use-mobile";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export default function MomentsSection() {
  const { data: moments = [], isLoading } = useMoments();
  const compact = useIsCompact();

  return (
    <div>
      <header className="mb-8 text-center">
        <p className="font-handwriting text-2xl text-rosegold">tiny notes worth keeping</p>
        <h2 className="font-serif-display text-3xl font-semibold text-ink sm:text-4xl">Little Moments</h2>
      </header>

      {isLoading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-40 animate-pulse rounded-2xl bg-sheet/60" />
          ))}
        </div>
      ) : moments.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-5xl">✨</p>
          <p className="mt-4 font-handwriting text-2xl text-mut">No little moments collected yet. They are everywhere — I just need to notice them.</p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {moments.map((m, i) => (
            <motion.article
              key={m.id}
              initial={{ opacity: 0, y: 28, rotate: 0 }}
              whileInView={{ opacity: 1, y: 0, rotate: compact ? 0 : ((i * 11) % 5) - 2 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.55, delay: (i % 3) * 0.12, ease: "easeOut" }}
              whileHover={{ rotate: 0, scale: 1.03, transition: { duration: 0.25 } }}
              className="relative rounded-2xl border border-line bg-sheet/80 p-5 shadow-[0_6px_18px_var(--glass-shadow)]"
              style={{
                background:
                  i % 3 === 0
                    ? "linear-gradient(135deg, var(--paper), var(--blush))"
                    : i % 3 === 1
                      ? "linear-gradient(135deg, var(--paper), var(--lav))"
                      : "linear-gradient(135deg, var(--paper), var(--blush))",
              }}
            >
              {/* tape */}
              <span
                aria-hidden
                className="absolute -top-3 left-1/2 h-6 w-20 -translate-x-1/2 rotate-[-3deg] rounded-sm bg-soft/60 backdrop-blur-[1px]"
              />
              <div className="mb-2 flex items-start justify-between">
                <span className="text-3xl" aria-hidden>{m.icon}</span>
                <time className="text-[11px] uppercase tracking-widest text-rosegold">{formatDate(m.momentDate)}</time>
              </div>
              <h3 className="font-serif-display text-lg font-semibold text-ink">{m.title}</h3>
              <p className="mt-1.5 diary-prose text-lg leading-snug text-ink-soft">{m.note}</p>
            </motion.article>
          ))}
        </div>
      )}
    </div>
  );
}
