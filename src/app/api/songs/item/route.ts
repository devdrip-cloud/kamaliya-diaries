import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { ok, err, requireAuth } from "@/lib/api-helpers";

export async function PUT(req: NextRequest, _ctx: { params: Promise<Record<string, string>> }) {
  const denied = await requireAuth();
  if (denied) return denied;
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return err("Missing id");
  try {
    const body = await req.json();
    const song = await db.song.update({
      where: { id },
      data: {
        title: body.title !== undefined ? String(body.title).slice(0, 200) : undefined,
        artist: body.artist !== undefined ? String(body.artist).slice(0, 200) : undefined,
        coverUrl: body.coverUrl !== undefined ? body.coverUrl || null : undefined,
        spotifyUrl: body.spotifyUrl !== undefined ? body.spotifyUrl || null : undefined,
        youtubeUrl: body.youtubeUrl !== undefined ? body.youtubeUrl || null : undefined,
        description: body.description !== undefined ? String(body.description).slice(0, 1000) : undefined,
        sortOrder: body.sortOrder !== undefined ? Number(body.sortOrder) : undefined,
      },
    });
    return ok(song);
  } catch {
    return err("Could not update song", 500);
  }
}

export async function DELETE(req: NextRequest, _ctx: { params: Promise<Record<string, string>> }) {
  const denied = await requireAuth();
  if (denied) return denied;
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return err("Missing id");
  try {
    await db.song.delete({ where: { id } });
    return ok({ success: true });
  } catch {
    return err("Could not delete song", 500);
  }
}
