import { ok, requireAuth } from "@/lib/api-helpers";
import { db } from "@/lib/db";

export async function GET() {
  const denied = await requireAuth();
  if (denied) return denied;
  const [entries, photos, memories, letters, moments, songs, drafts, privateEntries, privateLetters, guestbook] =
    await Promise.all([
      db.diaryEntry.count(),
      db.galleryImage.count(),
      db.memory.count(),
      db.letter.count(),
      db.moment.count(),
      db.song.count(),
      db.diaryEntry.count({ where: { status: "draft" } }),
      db.diaryEntry.count({ where: { visibility: "private" } }),
      db.letter.count({ where: { isPrivate: true } }),
      db.guestbookMessage.count(),
    ]);
  const privates = privateEntries + privateLetters;
  const recentEntries = await db.diaryEntry.findMany({
    orderBy: { updatedAt: "desc" },
    take: 6,
    select: { id: true, title: true, mood: true, updatedAt: true, status: true, visibility: true },
  });
  return ok({ entries, photos, memories, letters, moments, songs, drafts, privates, guestbook, recentEntries });
}
