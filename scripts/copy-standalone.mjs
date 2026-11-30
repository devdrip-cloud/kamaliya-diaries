/**
 * Copies static assets into the standalone build output.
 * Cross-platform (Windows / Linux / macOS) replacement for `cp -r`.
 */
import { cpSync, existsSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const standalone = join(root, ".next", "standalone");

if (!existsSync(standalone)) {
  console.warn("[postbuild] standalone output not found, skipping copy.");
  process.exit(0);
}

cpSync(join(root, ".next", "static"), join(standalone, ".next", "static"), { recursive: true });
cpSync(join(root, "public"), join(standalone, "public"), { recursive: true });

console.log("[postbuild] static assets copied into standalone output.");
