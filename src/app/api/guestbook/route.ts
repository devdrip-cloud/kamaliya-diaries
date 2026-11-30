import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { ok, err } from "@/lib/api-helpers";
import { isAuthenticated, rateLimit } from "@/lib/auth";

/**
 * GET  /api/guestbook         → approved messages (public)
 * GET  /api/guestbook?all=1   → every message incl. unapproved (admin only)
 */
export async function GET(req: NextRequest) {
  const wantsAll = req.nextUrl.searchParams.get("all") === "1";
  const authed = wantsAll ? await isAuthenticated() : false;
  const messages = await db.guestbookMessage.findMany({
    where: authed ? {} : { approved: true },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return ok(messages);
}

/** POST /api/guestbook — visitors leave a warm note. Rate limited. */
export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "anonymous";
  if (!rateLimit(`guestbook:${ip}`, 5, 10 * 60 * 1000)) {
    return err("You've sent quite a few petals already — try again a little later 🌸", 429);
  }
  try {
    const body = await req.json();
    const name = String(body.name ?? "").trim().slice(0, 60);
    const message = String(body.message ?? "").trim().slice(0, 500);
    const flower = String(body.flower ?? "🌸").slice(0, 8);
    if (!name) return err("Please tell us your name or nickname");
    if (!message) return err("Please write a little note");
    const created = await db.guestbookMessage.create({
      data: { name, message, flower },
    });
    return ok(created);
  } catch {
    return err("Could not save your note", 500);
  }
}
