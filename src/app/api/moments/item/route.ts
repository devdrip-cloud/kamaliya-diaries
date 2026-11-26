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
    const moment = await db.moment.update({
      where: { id },
      data: {
        title: body.title !== undefined ? String(body.title).slice(0, 200) : undefined,
        note: body.note !== undefined ? String(body.note).slice(0, 2000) : undefined,
        icon: body.icon !== undefined ? body.icon : undefined,
        momentDate: body.momentDate ? new Date(body.momentDate) : undefined,
      },
    });
    return ok(moment);
  } catch {
    return err("Could not update moment", 500);
  }
}

export async function DELETE(req: NextRequest, _ctx: { params: Promise<Record<string, string>> }) {
  const denied = await requireAuth();
  if (denied) return denied;
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return err("Missing id");
  try {
    await db.moment.delete({ where: { id } });
    return ok({ success: true });
  } catch {
    return err("Could not delete moment", 500);
  }
}
