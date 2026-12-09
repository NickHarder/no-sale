/**
 * Two probes of what an extension can do on Amazon's pages, for the audit's reproductions. Each
 * writes a throwaway Manifest V3 extension to a temporary folder and loads it in Playwright's
 * Chromium.
 *
 * - `timing <address> [<address> ...]`: on live product pages, when the "was" price and the savings
 *   first exist, against first paint, DOMContentLoaded and the moment a `document_idle` content
 *   script runs. Prints one line of milliseconds for each page.
 * - `module-import`: whether a content script declared in the manifest may `import` another file.
 *   It serves a page at an Amazon address itself and prints whether the script ran.
 *
 * Run: `node tools/probe-extension.ts timing https://www.amazon.com/dp/<id>` or
 * `node tools/probe-extension.ts module-import`
 */
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { type BrowserContext, chromium } from "playwright";

/** How long the module probe waits for its script to mark the page, in milliseconds. */
const MODULE_PROBE_WAIT_MILLISECONDS = 5000;

/** How long the timing probe lets a page settle after its load event, in milliseconds. */
const TIMING_SETTLE_MILLISECONDS = 1500;

/** The timing probe's script at document_start: it records when each thing first happens. */
const TIMING_START_SCRIPT = `
const timings = { startScriptMs: performance.now() };
new MutationObserver(() => {
  if (timings.basisPriceMs === undefined && document.querySelector(".basisPrice")) {
    timings.basisPriceMs = performance.now();
  }
  if (timings.savingsMs === undefined && document.querySelector(".savingsPercentage")) {
    timings.savingsMs = performance.now();
  }
}).observe(document, { childList: true, subtree: true });
document.addEventListener("DOMContentLoaded", () => { timings.domContentLoadedMs = performance.now(); });
new PerformanceObserver((list) => {
  for (const entry of list.getEntries()) {
    if (entry.name === "first-contentful-paint") { timings.firstContentfulPaintMs = entry.startTime; }
  }
}).observe({ type: "paint", buffered: true });
const marker = document.createElement("meta");
marker.id = "timing-probe";
document.documentElement.appendChild(marker);
setInterval(() => { marker.setAttribute("content", JSON.stringify(timings)); }, 100);
globalThis.timingProbe = timings;
`;

/** The timing probe's script at document_idle, in the same isolated world as the one above. */
const TIMING_IDLE_SCRIPT = "globalThis.timingProbe.idleScriptMs = performance.now();";

/** Thrown when the command line names no probe, or the timing probe no address. */
class UsageError extends Error {
  override readonly name = "UsageError";
}

/** Write an extension's files to a new temporary folder and return the folder. */
function writeExtension(files: Readonly<Record<string, string>>): string {
  const extensionFolder = mkdtempSync(join(tmpdir(), "probe-extension-"));
  for (const [fileName, fileText] of Object.entries(files)) {
    writeFileSync(join(extensionFolder, fileName), fileText);
  }
  return extensionFolder;
}

/** Open Chromium with only the given extension loaded. */
async function openWithExtension(extensionFolder: string): Promise<BrowserContext> {
  const profileFolder = mkdtempSync(join(tmpdir(), "probe-profile-"));
  const context = await chromium.launchPersistentContext(profileFolder, {
    channel: "chromium",
    locale: "en-US",
    args: [`--disable-extensions-except=${extensionFolder}`, `--load-extension=${extensionFolder}`],
  });
  return context;
}

/** Print, for each live product page, when the sale framing exists against when scripts run. */
async function probeTiming(addresses: readonly string[]): Promise<void> {
  const manifest = {
    manifest_version: 3,
    name: "timing probe",
    version: "0.0.1",
    content_scripts: [
      { matches: ["https://www.amazon.com/*"], js: ["at-start.js"], run_at: "document_start" },
      { matches: ["https://www.amazon.com/*"], js: ["at-idle.js"], run_at: "document_idle" },
    ],
  };
  const extensionFolder = writeExtension({
    "manifest.json": JSON.stringify(manifest),
    "at-start.js": TIMING_START_SCRIPT,
    "at-idle.js": TIMING_IDLE_SCRIPT,
  });
  const context = await openWithExtension(extensionFolder);
  const page = await context.newPage();
  for (const address of addresses) {
    const response = await page.goto(address, { waitUntil: "load" });
    const serverHtml = response === null ? "" : await response.text();
    await page.waitForTimeout(TIMING_SETTLE_MILLISECONDS);
    const timingsText = (await page.getAttribute("#timing-probe", "content")) ?? "{}";
    const timingLine = {
      address,
      basisPriceInServerHtml: serverHtml.includes("basisPrice"),
      savingsInServerHtml: serverHtml.includes("savingsPercentage"),
      timings: JSON.parse(timingsText) as unknown,
    };
    console.log(JSON.stringify(timingLine));
  }
  await context.close();
}

/** Print whether a manifest-declared content script that uses `import` runs at all. */
async function probeModuleImport(): Promise<void> {
  const manifest = {
    manifest_version: 3,
    name: "module probe",
    version: "0.0.1",
    content_scripts: [{ matches: ["https://www.amazon.com/*"], js: ["content.js"] }],
  };
  const extensionFolder = writeExtension({
    "manifest.json": JSON.stringify(manifest),
    "content.js": 'import { markPage } from "./helper.js";\nmarkPage();\n',
    "helper.js": 'export function markPage() { document.body.dataset.moduleProbe = "ran"; }\n',
  });
  const context = await openWithExtension(extensionFolder);
  await context.route("https://www.amazon.com/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "text/html",
      body: "<html><body>probe</body></html>",
    }),
  );
  const page = await context.newPage();
  await page.goto("https://www.amazon.com/dp/B000PROBE0");
  await page.waitForTimeout(MODULE_PROBE_WAIT_MILLISECONDS);
  const markedValue = await page.getAttribute("body", "data-module-probe");
  const scriptRan = markedValue === "ran";
  console.log(JSON.stringify({ probe: "module-import", scriptRan }));
  await context.close();
}

/** Run the probe the command line names. */
async function main(): Promise<void> {
  const [probeName, ...addresses] = process.argv.slice(2);
  if (probeName === "timing" && addresses.length > 0) {
    await probeTiming(addresses);
    return;
  }
  if (probeName === "module-import") {
    await probeModuleImport();
    return;
  }
  throw new UsageError(
    "Name a probe: node tools/probe-extension.ts timing <address> [...] | module-import",
  );
}

await main();
