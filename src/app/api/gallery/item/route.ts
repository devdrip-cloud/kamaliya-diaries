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
    const image = await db.galleryImage.update({
      where: { id },
      data: {
        url: body.url !== undefined ? String(body.url) : undefined,
        caption: body.caption !== undefined ? String(body.caption).slice(0, 500) : undefined,
        category: body.category !== undefined ? body.category : undefined,
        imageDate: body.imageDate ? new Date(body.imageDate) : undefined,
        sortOrder: body.sortOrder !== undefined ? Number(body.sortOrder) : undefined,
      },
    });
    return ok(image);
  } catch {
    return err("Could not update image", 500);
  }
}

export async function DELETE(req: NextRequest, _ctx: { params: Promise<Record<string, string>> }) {
  const denied = await requireAuth();
  if (denied) return denied;
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return err("Missing id");
  try {
    await db.galleryImage.delete({ where: { id } });
    return ok({ success: true });
  } catch {
    return err("Could not delete image", 500);
  }
}
