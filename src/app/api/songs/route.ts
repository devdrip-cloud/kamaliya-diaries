import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { ok, err, requireAuth } from "@/lib/api-helpers";

export async function GET() {
  const songs = await db.song.findMany({ orderBy: { sortOrder: "asc" } });
  return ok(songs);
}

export async function POST(req: NextRequest) {
  const denied = await requireAuth();
  if (denied) return denied;
  try {
    const body = await req.json();
    if (!body.title || !body.artist) return err("Title and artist are required");
    const count = await db.song.count();
    const song = await db.song.create({
      data: {
        title: String(body.title).slice(0, 200),
        artist: String(body.artist).slice(0, 200),
        coverUrl: body.coverUrl || null,
        spotifyUrl: body.spotifyUrl || null,
        youtubeUrl: body.youtubeUrl || null,
        description: String(body.description || "").slice(0, 1000),
        sortOrder: Number(body.sortOrder) || count,
      },
    });
    return ok(song);
  } catch {
    return err("Could not add song", 500);
  }
}
