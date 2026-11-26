import { NextRequest } from "next/server";
import {
  ensureAdminSeed,
  setSessionCookie,
  verifyPassword,
  rateLimit,
} from "@/lib/auth";
import { ok, err } from "@/lib/api-helpers";
import { db } from "@/lib/db";

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  if (!rateLimit(`login:${ip}`, 5, 15 * 60 * 1000)) {
    return err("Too many attempts. Please try again later.", 429);
  }
  try {
    const { password } = (await req.json()) as { password?: string };
    if (!password) return err("Password is required");
    await ensureAdminSeed();
    const admin = await db.admin.findUnique({ where: { id: "main" } });
    if (!admin || !verifyPassword(password, admin.passwordHash)) {
      return err("Incorrect password", 401);
    }
    await setSessionCookie();
    return ok({ success: true });
  } catch {
    return err("Something went wrong", 500);
  }
}
