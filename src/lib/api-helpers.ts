import { NextResponse } from "next/server";
import { isAuthenticated } from "./auth";

export const ok = (data: unknown) => NextResponse.json(data);
export const err = (message: string, status = 400) =>
  NextResponse.json({ error: message }, { status });

export async function requireAuth(): Promise<NextResponse | null> {
  const authed = await isAuthenticated();
  if (!authed) return err("Unauthorized", 401);
  return null;
}

export function publicFilter(visibility: string, status?: string): boolean {
  const visible = visibility === "public" || visibility === "unlisted";
  const live = !status || status === "published";
  return visible && live;
}
