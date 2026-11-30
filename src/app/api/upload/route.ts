import { NextRequest } from "next/server";
import { requireAuth, ok, err } from "@/lib/api-helpers";
import { storeImage, STORAGE_DRIVER } from "@/lib/storage";

const MAX_SIZE = 8 * 1024 * 1024; // 8MB

const ALLOWED_TYPES: Set<string> = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

export async function POST(req: NextRequest) {
  const denied = await requireAuth();
  if (denied) return denied;
  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!file || !(file instanceof File)) return err("No file provided");
    if (!ALLOWED_TYPES.has(file.type)) {
      return err("Only JPEG, PNG, WebP, GIF or AVIF images are allowed");
    }
    if (file.size > MAX_SIZE) return err("Image must be smaller than 8MB");

    const buffer = Buffer.from(await file.arrayBuffer());
    const url = await storeImage(buffer, file.type);
    return ok({ url, driver: STORAGE_DRIVER });
  } catch (e) {
    const message =
      e instanceof Error && e.message.startsWith("Storage:")
        ? e.message.replace("Storage: ", "")
        : "Upload failed";
    return err(message, 500);
  }
}
