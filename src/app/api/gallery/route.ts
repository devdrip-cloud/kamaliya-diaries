import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { ok, err, requireAuth } from "@/lib/api-helpers";

export async function GET() {
  const images = await db.galleryImage.findMany({ orderBy: { sortOrder: "asc" } });
  return ok(images);
}

export async function POST(req: NextRequest) {
  const denied = await requireAuth();
  if (denied) return denied;
  try {
    const body = await req.json();
    if (!body.url) return err("Image url is required");
    const count = await db.galleryImage.count();
    const image = await db.galleryImage.create({
      data: {
        url: String(body.url),
        caption: String(body.caption || "").slice(0, 500),
        category: body.category || "Moments",
        imageDate: body.imageDate ? new Date(body.imageDate) : new Date(),
        sortOrder: Number(body.sortOrder) || count,
      },
    });
    return ok(image);
  } catch {
    return err("Could not add image", 500);
  }
}
