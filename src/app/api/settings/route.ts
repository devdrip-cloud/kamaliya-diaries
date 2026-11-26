import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { ok, err, requireAuth } from "@/lib/api-helpers";

export async function GET() {
  let settings = await db.siteSetting.findUnique({ where: { id: "main" } });
  if (!settings) {
    settings = await db.siteSetting.create({ data: { id: "main" } });
  }
  return ok(settings);
}

export async function PUT(req: NextRequest) {
  const denied = await requireAuth();
  if (denied) return denied;
  try {
    const body = await req.json();
    const settings = await db.siteSetting.upsert({
      where: { id: "main" },
      update: {
        welcomeTitle: body.welcomeTitle !== undefined ? String(body.welcomeTitle).slice(0, 300) : undefined,
        brandPhrase: body.brandPhrase !== undefined ? String(body.brandPhrase).slice(0, 300) : undefined,
        aboutText: body.aboutText !== undefined ? String(body.aboutText).slice(0, 5000) : undefined,
        profileImage: body.profileImage !== undefined ? body.profileImage || null : undefined,
        theme: body.theme !== undefined ? body.theme : undefined,
        musicEnabled: body.musicEnabled !== undefined ? Boolean(body.musicEnabled) : undefined,
        animationsEnabled: body.animationsEnabled !== undefined ? Boolean(body.animationsEnabled) : undefined,
        sectionsConfig:
          body.sectionsConfig !== undefined ? JSON.stringify(body.sectionsConfig) : undefined,
      },
      create: { id: "main" },
    });
    return ok(settings);
  } catch {
    return err("Could not save settings", 500);
  }
}
