import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { ok, err, requireAuth } from "@/lib/api-helpers";

/** PUT /api/guestbook/item?id=... — approve / unapprove (admin). */
export async function PUT(req: NextRequest, _ctx: { params: Promise<Record<string, string>> }) {
  const denied = await requireAuth();
  if (denied) return denied;
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return err("Missing id");
  try {
    const body = await req.json();
    const message = await db.guestbookMessage.update({
      where: { id },
      data: {
        approved: body.approved !== undefined ? Boolean(body.approved) : undefined,
        message: body.message !== undefined ? String(body.message).slice(0, 500) : undefined,
      },
    });
    return ok(message);
  } catch {
    return err("Could not update message", 500);
  }
}

/** DELETE /api/guestbook/item?id=... — remove a message (admin). */
export async function DELETE(req: NextRequest, _ctx: { params: Promise<Record<string, string>> }) {
  const denied = await requireAuth();
  if (denied) return denied;
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return err("Missing id");
  try {
    await db.guestbookMessage.delete({ where: { id } });
    return ok({ success: true });
  } catch {
    return err("Could not delete message", 500);
  }
}
