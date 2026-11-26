import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { ok, err, requireAuth } from "@/lib/api-helpers";

export async function GET() {
  const memories = await db.memory.findMany({ orderBy: [{ featured: "desc" }, { memoryDate: "desc" }] });
  return ok(memories);
}

export async function POST(req: NextRequest) {
  const denied = await requireAuth();
  if (denied) return denied;
  try {
    const body = await req.json();
    if (!body.title || !body.imageUrl) return err("Title and image are required");
    const memory = await db.memory.create({
      data: {
        title: String(body.title).slice(0, 200),
        caption: String(body.caption || "").slice(0, 2000),
        imageUrl: String(body.imageUrl),
        memoryDate: body.memoryDate ? new Date(body.memoryDate) : new Date(),
        sticker: body.sticker || "🌼",
        featured: Boolean(body.featured),
        sortOrder: Number(body.sortOrder) || 0,
      },
    });
    return ok(memory);
  } catch {
    return err("Could not create memory", 500);
  }
}
