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
    const existing = await db.diaryEntry.findUnique({ where: { id } });
    if (!existing) return err("Entry not found", 404);
    const entry = await db.diaryEntry.update({
      where: { id },
      data: {
        title: body.title !== undefined ? String(body.title).slice(0, 200) : undefined,
        content: body.content !== undefined ? String(body.content).slice(0, 20000) : undefined,
        mood: body.mood !== undefined ? body.mood : undefined,
        moodEmoji: body.moodEmoji !== undefined ? body.moodEmoji : undefined,
        entryDate: body.entryDate ? new Date(body.entryDate) : undefined,
        imageUrl: body.imageUrl !== undefined ? body.imageUrl || null : undefined,
        stickers:
          body.stickers !== undefined
            ? JSON.stringify(Array.isArray(body.stickers) ? body.stickers.slice(0, 12) : [])
            : undefined,
        status: body.status !== undefined ? (body.status === "draft" ? "draft" : "published") : undefined,
        visibility:
          body.visibility !== undefined && ["public", "private", "unlisted"].includes(body.visibility)
            ? body.visibility
            : undefined,
        unlistedToken:
          body.visibility === "unlisted" && !existing.unlistedToken
            ? Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)
            : undefined,
      },
    });
    return ok(entry);
  } catch {
    return err("Could not update entry", 500);
  }
}

export async function DELETE(req: NextRequest, _ctx: { params: Promise<Record<string, string>> }) {
  const denied = await requireAuth();
  if (denied) return denied;
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return err("Missing id");
  try {
    await db.diaryEntry.delete({ where: { id } });
    return ok({ success: true });
  } catch {
    return err("Could not delete entry", 500);
  }
}
