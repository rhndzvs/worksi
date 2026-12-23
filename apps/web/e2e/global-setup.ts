import { writeFileSync } from "node:fs";

// Next.js points the tracked next-env.d.ts at the E2E build directory when the
// E2E web server starts. Put back the content saved by playwright.config.ts.
export default function restoreNextEnv() {
  const original = process.env.E2E_ORIGINAL_NEXT_ENV;
  if (original) writeFileSync("next-env.d.ts", original);
}
