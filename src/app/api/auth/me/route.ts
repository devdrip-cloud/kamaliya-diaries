import { isAuthenticated } from "@/lib/auth";
import { ok } from "@/lib/api-helpers";

export async function GET() {
  return ok({ authed: await isAuthenticated() });
}
