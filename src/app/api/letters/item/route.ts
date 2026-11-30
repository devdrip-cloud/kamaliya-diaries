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
    const letter = await db.letter.update({
      where: { id },
      data: {
        title: body.title !== undefined ? String(body.title).slice(0, 200) : undefined,
        body: body.body !== undefined ? String(body.body).slice(0, 20000) : undefined,
        kind: body.kind !== undefined ? body.kind : undefined,
        isPrivate: body.isPrivate !== undefined ? Boolean(body.isPrivate) : undefined,
        unlockAt:
          body.unlockAt !== undefined ? (body.unlockAt ? new Date(body.unlockAt) : null) : undefined,
      },
    });
    return ok(letter);
  } catch {
    return err("Could not update letter", 500);
  }
}

export async function DELETE(req: NextRequest, _ctx: { params: Promise<Record<string, string>> }) {
  const denied = await requireAuth();
  if (denied) return denied;
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return err("Missing id");
  try {
    await db.letter.delete({ where: { id } });
    return ok({ success: true });
  } catch {
    return err("Could not delete letter", 500);
  }
}
