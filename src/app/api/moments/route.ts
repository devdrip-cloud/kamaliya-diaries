import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { ok, err, requireAuth } from "@/lib/api-helpers";

export async function GET() {
  const moments = await db.moment.findMany({ orderBy: { momentDate: "desc" } });
  return ok(moments);
}

export async function POST(req: NextRequest) {
  const denied = await requireAuth();
  if (denied) return denied;
  try {
    const body = await req.json();
    if (!body.title || !body.note) return err("Title and note are required");
    const moment = await db.moment.create({
      data: {
        title: String(body.title).slice(0, 200),
        note: String(body.note).slice(0, 2000),
        icon: body.icon || "✨",
        momentDate: body.momentDate ? new Date(body.momentDate) : new Date(),
      },
    });
    return ok(moment);
  } catch {
    return err("Could not create moment", 500);
  }
}
