import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { ok, err, requireAuth } from "@/lib/api-helpers";
import { isAuthenticated } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const authed = await isAuthenticated();
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || "";
  const mood = searchParams.get("mood") || "";
  const token = searchParams.get("token") || "";

  const entries = await db.diaryEntry.findMany({
    orderBy: { entryDate: "desc" },
  });

  const filtered = entries.filter((e) => {
    if (authed) return true;
    if (token && e.unlistedToken && e.unlistedToken === token) return true;
    return e.visibility === "public" && e.status === "published";
  });

  const searched = filtered.filter((e) => {
    const matchesQ =
      !q || e.title.toLowerCase().includes(q.toLowerCase()) || e.content.toLowerCase().includes(q.toLowerCase());
    const matchesMood = !mood || e.mood === mood;
    return matchesQ && matchesMood;
  });

  return ok(searched);
}

export async function POST(req: NextRequest) {
  const denied = await requireAuth();
  if (denied) return denied;
  try {
    const body = await req.json();
    if (!body.title || !body.content) return err("Title and content are required");
    const entry = await db.diaryEntry.create({
      data: {
        title: String(body.title).slice(0, 200),
        content: String(body.content).slice(0, 20000),
        mood: body.mood || "Happy",
        moodEmoji: body.moodEmoji || "🌸",
        entryDate: body.entryDate ? new Date(body.entryDate) : new Date(),
        imageUrl: body.imageUrl || null,
        stickers: JSON.stringify(Array.isArray(body.stickers) ? body.stickers.slice(0, 12) : []),
        status: body.status === "draft" ? "draft" : "published",
        visibility: ["public", "private", "unlisted"].includes(body.visibility)
          ? body.visibility
          : "public",
        unlistedToken:
          body.visibility === "unlisted"
            ? Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)
            : null,
      },
    });
    return ok(entry);
  } catch {
    return err("Could not create entry", 500);
  }
}
