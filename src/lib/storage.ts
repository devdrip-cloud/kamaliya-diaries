import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import sharp from "sharp";

/**
 * Pluggable image storage.
 *
 * Set STORAGE_DRIVER to switch backends:
 *   - "local"      (default) — writes to /public/uploads on disk
 *   - "cloudinary" — expects CLOUDINARY_URL / CLOUDINARY_CLOUD_NAME + upload preset
 *   - "supabase"   — expects SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY + SUPABASE_BUCKET
 *
 * Every driver returns a public URL for the stored image, so the rest of the
 * app never needs to know where files physically live.
 */

export const STORAGE_DRIVER = (process.env.STORAGE_DRIVER || "local").toLowerCase();

export const IMAGE_MAX_DIMENSION = 1920;

function extensionFor(mime: string): string {
  switch (mime) {
    case "image/jpeg": return "jpg";
    case "image/png": return "png";
    case "image/webp": return "webp";
    case "image/gif": return "gif";
    case "image/avif": return "avif";
    default: return "jpg";
  }
}

/** Compress + resize with sharp. GIFs are passed through untouched (animation). */
async function compress(input: Buffer, mime: string): Promise<{ data: Buffer; ext: string }> {
  const ext = extensionFor(mime);
  if (mime === "image/gif") return { data: input, ext };

  const pipeline = sharp(input)
    .rotate() // honour EXIF orientation
    .resize({ width: IMAGE_MAX_DIMENSION, height: IMAGE_MAX_DIMENSION, fit: "inside", withoutEnlargement: true });

  switch (ext) {
    case "png":
      return { data: await pipeline.png({ compressionLevel: 9 }).toBuffer(), ext };
    case "webp":
      return { data: await pipeline.webp({ quality: 82 }).toBuffer(), ext };
    case "avif":
      return { data: await pipeline.avif({ quality: 60 }).toBuffer(), ext };
    default:
      return { data: await pipeline.jpeg({ quality: 82, mozjpeg: true }).toBuffer(), ext };
  }
}

function randomName(ext: string): string {
  return `${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${ext}`;
}

async function storeLocal(data: Buffer, ext: string): Promise<string> {
  const name = randomName(ext);
  const dir = path.join(process.cwd(), "public", "uploads");
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, name), data);
  return `/uploads/${name}`;
}

async function storeCloudinary(data: Buffer): Promise<string> {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  const preset = process.env.CLOUDINARY_UPLOAD_PRESET;
  if (!cloud || !preset) {
    throw new Error("Storage: set CLOUDINARY_CLOUD_NAME and CLOUDINARY_UPLOAD_PRESET to use the cloudinary driver");
  }
  const form = new FormData();
  form.append("file", new Blob([new Uint8Array(data)]), "image");
  form.append("upload_preset", preset);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, {
    method: "POST",
    body: form,
  });
  if (!res.ok) throw new Error("Storage: cloudinary upload failed");
  const json = (await res.json()) as { secure_url?: string };
  if (!json.secure_url) throw new Error("Storage: cloudinary returned no url");
  return json.secure_url;
}

async function storeSupabase(data: Buffer, ext: string): Promise<string> {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = process.env.SUPABASE_BUCKET || "uploads";
  if (!url || !key) {
    throw new Error("Storage: set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to use the supabase driver");
  }
  const name = randomName(ext);
  const res = await fetch(`${url}/storage/v1/object/${bucket}/${name}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": `image/${ext}`,
      "cache-control": "3600",
    },
    body: new Uint8Array(data),
  });
  if (!res.ok) throw new Error("Storage: supabase upload failed");
  return `${url}/storage/v1/object/public/${bucket}/${name}`;
}

/** Compress and store an uploaded image; returns its public URL. */
export async function storeImage(input: Buffer, mime: string): Promise<string> {
  const { data, ext } = await compress(input, mime);
  switch (STORAGE_DRIVER) {
    case "cloudinary":
      return storeCloudinary(data);
    case "supabase":
      return storeSupabase(data, ext);
    case "local":
    default:
      return storeLocal(data, ext);
  }
}
