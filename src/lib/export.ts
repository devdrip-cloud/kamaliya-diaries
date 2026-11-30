"use client";

import type { DiaryEntry } from "./client-types";

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/** Downloads a full JSON backup of every content collection. */
export async function downloadJsonBackup(): Promise<void> {
  const collections = [
    "entries",
    "memories",
    "moments",
    "gallery",
    "letters",
    "songs",
    "settings",
    "guestbook",
  ] as const;
  const endpointFor: Record<(typeof collections)[number], string> = {
    entries: "/api/entries",
    memories: "/api/memories",
    moments: "/api/moments",
    gallery: "/api/gallery",
    letters: "/api/letters?all=1",
    songs: "/api/songs",
    settings: "/api/settings",
    guestbook: "/api/guestbook?all=1",
  };
  const backup: Record<string, unknown> = { exportedAt: new Date().toISOString() };
  await Promise.all(
    collections.map(async (key) => {
      const res = await fetch(endpointFor[key], { cache: "no-store" });
      backup[key] = res.ok ? await res.json() : null;
    })
  );
  triggerDownload(
    JSON.stringify(backup, null, 2),
    `kamaliya-diaries-backup-${new Date().toISOString().slice(0, 10)}.json`,
    "application/json"
  );
}

/**
 * Opens a print-ready, book-styled view of all published diary pages.
 * The browser print dialog lets the owner save it as a PDF.
 */
export function printDiaryBook(entries: DiaryEntry[], ownerName = "Kamali"): void {
  const published = entries
    .filter((e) => e.status === "published")
    .sort((a, b) => +new Date(a.entryDate) - +new Date(b.entryDate));

  const pages = published
    .map(
      (e) => `
      <article class="page">
        <header>
          <span class="mood">${esc(e.moodEmoji)} ${esc(e.mood)}</span>
          <time>${esc(fmtDate(e.entryDate))}</time>
        </header>
        <h2>${esc(e.title)}</h2>
        ${e.imageUrl ? `<img src="${esc(e.imageUrl)}" alt="${esc(e.title)}" />` : ""}
        <div class="content">${esc(e.content).replace(/\n/g, "<br/>")}</div>
      </article>`
    )
    .join("\n");

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"/>
<title>Kamaliya Diaries — ${new Date().toLocaleDateString("en-GB")}</title>
<style>
  @page { margin: 18mm; }
  body { font-family: Georgia, 'Times New Roman', serif; color: #493344; background: #fffdf8; margin: 0 auto; max-width: 720px; padding: 32px; }
  .cover { text-align: center; padding: 120px 0 80px; page-break-after: always; }
  .cover h1 { font-size: 42px; margin: 8px 0; }
  .cover p { color: #9d6168; font-style: italic; }
  .page { page-break-after: always; padding: 24px 0; border-bottom: 1px solid #f0d9e3; }
  .page header { display: flex; justify-content: space-between; color: #9d6168; font-size: 13px; }
  .page .mood { background: #f8dce8; border-radius: 999px; padding: 4px 14px; }
  .page h2 { font-size: 26px; margin: 14px 0; }
  .page img { max-width: 100%; border-radius: 12px; }
  .page .content { font-size: 17px; line-height: 1.85; }
  @media print { body { padding: 0; } }
</style></head>
<body>
  <section class="cover">
    <div>🦋</div>
    <h1>Kamaliya Diaries</h1>
    <p>Loving the way I am 💗</p>
    <p>${published.length} pages · exported ${esc(new Date().toLocaleDateString("en-GB"))}</p>
  </section>
  ${pages}
  <script>window.onload = () => window.print();</script>
</body></html>`;

  const win = window.open("", "_blank");
  if (!win) {
    alert("Please allow pop-ups to export the diary book.");
    return;
  }
  win.document.write(html);
  win.document.close();
}

function triggerDownload(content: string, filename: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
