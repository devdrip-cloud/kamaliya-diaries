import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { ok, err, requireAuth } from "@/lib/api-helpers";
import { isAuthenticated } from "@/lib/auth";

export async function GET() {
  const authed = await isAuthenticated();
  const letters = await db.letter.findMany({ orderBy: { createdAt: "desc" } });
  // Private letters are never exposed to unauthenticated visitors.
  const visible = authed ? letters : letters.filter((l) => !l.isPrivate);
  // Time capsules: keep their contents sealed until unlockAt arrives
  // (the body is stripped server-side so it never reaches the browser).
  const now = Date.now();
  return ok(
    visible.map((l) =>
      !authed && l.unlockAt && new Date(l.unlockAt).getTime() > now
        ? { ...l, body: "", locked: true }
        : { ...l, locked: false }
    )
  );
}

export async function POST(req: NextRequest) {
  const denied = await requireAuth();
  if (denied) return denied;
  try {
    const body = await req.json();
    if (!body.title || !body.body) return err("Title and body are required");
    const letter = await db.letter.create({
      data: {
        title: String(body.title).slice(0, 200),
        body: String(body.body).slice(0, 20000),
        kind: body.kind || "Future",
        isPrivate: Boolean(body.isPrivate),
        unlockAt: body.unlockAt ? new Date(body.unlockAt) : null,
      },
    });
    return ok(letter);
  } catch {
    return err("Could not create letter", 500);
  }
}
