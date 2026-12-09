/**
 * Exit 3, the gate's "this machine is not set up", when Playwright's Chromium is not installed, so the
 * end-to-end check never reads a missing browser as a failure of the extension or as a pass.
 *
 * Run: `node tools/require-chromium.ts` (the `ts-e2e` check runs it first).
 */
import { existsSync } from "node:fs";

import { chromium } from "playwright";

/** The gate's exit status for a machine that is not set up. */
const MACHINE_NOT_SET_UP_EXIT_STATUS = 3;

const chromiumExecutablePath = chromium.executablePath();
if (!existsSync(chromiumExecutablePath)) {
  console.error(
    `ts-e2e: Playwright's Chromium is not installed (looked for ${chromiumExecutablePath}). Install it: npx playwright install chromium`,
  );
  process.exit(MACHINE_NOT_SET_UP_EXIT_STATUS);
}
