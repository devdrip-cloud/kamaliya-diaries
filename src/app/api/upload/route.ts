import { NextRequest } from "next/server";
import { requireAuth, ok, err } from "@/lib/api-helpers";
import fs from "fs";
import path from "path";
import crypto from "crypto";

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

export async function POST(req: NextRequest) {
  const denied = await requireAuth();
  if (denied) return denied;
  try {
    const form = await req.formData();
    const file = form.get("file") as File | null;
    if (!file) return err("No file provided");
    const ext = ALLOWED_TYPES[file.type];
    if (!ext) return err("Only JPEG, PNG, WebP, GIF or AVIF images are allowed");
    if (file.size > 8 * 1024 * 1024) return err("Image must be smaller than 8MB");
    const buffer = Buffer.from(await file.arrayBuffer());
    const name = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${ext}`;
    const dir = path.join(process.cwd(), "public", "uploads");
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, name), buffer);
    return ok({ url: `/uploads/${name}` });
  } catch {
    return err("Upload failed", 500);
  }
}
