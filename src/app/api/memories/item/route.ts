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
    const memory = await db.memory.update({
      where: { id },
      data: {
        title: body.title !== undefined ? String(body.title).slice(0, 200) : undefined,
        caption: body.caption !== undefined ? String(body.caption).slice(0, 2000) : undefined,
        imageUrl: body.imageUrl !== undefined ? String(body.imageUrl) : undefined,
        memoryDate: body.memoryDate ? new Date(body.memoryDate) : undefined,
        sticker: body.sticker !== undefined ? body.sticker : undefined,
        featured: body.featured !== undefined ? Boolean(body.featured) : undefined,
        sortOrder: body.sortOrder !== undefined ? Number(body.sortOrder) : undefined,
      },
    });
    return ok(memory);
  } catch {
    return err("Could not update memory", 500);
  }
}

export async function DELETE(req: NextRequest, _ctx: { params: Promise<Record<string, string>> }) {
  const denied = await requireAuth();
  if (denied) return denied;
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return err("Missing id");
  try {
    await db.memory.delete({ where: { id } });
    return ok({ success: true });
  } catch {
    return err("Could not delete memory", 500);
  }
}
