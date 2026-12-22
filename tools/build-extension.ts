/**
 * Build the extension into `dist/`, the folder Chrome loads unpacked and the end-to-end test runs:
 *
 * - `manifest.json`, copied from `src/`;
 * - a stylesheet for each shop, written from its rules (`src/shop-rules.ts`): `sale-framing.css` for
 *   Amazon, `sale-framing-<shop>.css` for each of the others;
 * - `content-script.js`, the content script bundled into one classic script, since a content script
 *   declared in the manifest cannot import (the audit's ARCH-03);
 * - `popup.html`, copied, and `popup.js`, the toolbar popup's script, bundled the same way;
 * - `background.js`, the service worker (the "off" badge and the welcome page), bundled the same way;
 * - `welcome.html`, `privacy.html` and their `page-style.css`, copied;
 * - `icons/`, the PNGs the manifest names, copied (`tools/make-icons.ts` draws them).
 *
 * Run: `node tools/build-extension.ts` (or `npm run build`).
 */
import { copyFileSync, cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { rolldown } from "rolldown";

import { saleColourStylesheetText } from "../src/sale-colour-rules.ts";
import { stylesheetText } from "../src/sale-framing-rules.ts";
import { stylesheetFileName, stylesheetRulesForShop } from "../src/shop-rules.ts";
import { SHOPS } from "../src/shops.ts";

/** The repository's root, one folder above this tool. */
const REPOSITORY_ROOT = join(import.meta.dirname, "..");

/** Where the extension's source is. */
const SOURCE_FOLDER = join(REPOSITORY_ROOT, "src");

/** Where the built extension goes; it is rebuilt whole each time. */
const BUILT_EXTENSION_FOLDER = join(REPOSITORY_ROOT, "dist");

/**
 * Bundle one entry of `src/` into one classic script in `dist/`, without its comments and spacing,
 * which every shop page would otherwise read. Names are kept, so the store's reviewer can read it.
 */
async function bundleScript(entryFileName: string, builtFileName: string): Promise<void> {
  const bundle = await rolldown({ input: join(SOURCE_FOLDER, entryFileName) });
  try {
    await bundle.write({
      file: join(BUILT_EXTENSION_FOLDER, builtFileName),
      format: "iife",
      minify: { compress: true, mangle: false, codegen: { removeWhitespace: true } },
    });
  } finally {
    await bundle.close();
  }
}

/** Write `dist/` from `src/`. */
async function main(): Promise<void> {
  rmSync(BUILT_EXTENSION_FOLDER, { recursive: true, force: true });
  mkdirSync(BUILT_EXTENSION_FOLDER, { recursive: true });
  copyFileSync(join(SOURCE_FOLDER, "manifest.json"), join(BUILT_EXTENSION_FOLDER, "manifest.json"));
  for (const shop of SHOPS) {
    writeFileSync(
      join(BUILT_EXTENSION_FOLDER, stylesheetFileName(shop)),
      stylesheetText(stylesheetRulesForShop(shop)) + saleColourStylesheetText(shop),
    );
  }
  await bundleScript("content-script.ts", "content-script.js");
  copyFileSync(join(SOURCE_FOLDER, "popup.html"), join(BUILT_EXTENSION_FOLDER, "popup.html"));
  await bundleScript("popup.ts", "popup.js");
  await bundleScript("background.ts", "background.js");
  for (const pageFileName of ["welcome.html", "privacy.html", "page-style.css"]) {
    copyFileSync(join(SOURCE_FOLDER, pageFileName), join(BUILT_EXTENSION_FOLDER, pageFileName));
  }
  cpSync(join(SOURCE_FOLDER, "icons"), join(BUILT_EXTENSION_FOLDER, "icons"), {
    recursive: true,
    filter: (sourcePath) => !sourcePath.endsWith(".svg"),
  });
  console.log(`built the extension in ${BUILT_EXTENSION_FOLDER}`);
}

await main();
