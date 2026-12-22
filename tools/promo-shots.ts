/**
 * Take the pictures No Sale's promo videos show, from the real, built extension (`dist/`), in
 * Playwright's Chromium: one made-up bag (`store/demo-bag.html`) with No Sale, wide and upright. As
 * in `tools/make-store-images.ts`, the demo page is served at an amazon.com address so the extension
 * acts on it, and every other request is refused, so nothing reaches Amazon.
 * `tools/make-promo-videos.ts` frames them.
 */
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { type BrowserContext, chromium } from "playwright";

/** The repository's root, one folder above this tool. */
const REPOSITORY_ROOT = join(import.meta.dirname, "..");

/** The built extension, which `npm run build` writes. */
const BUILT_EXTENSION_FOLDER = join(REPOSITORY_ROOT, "dist");

/** Where the demo page is. */
const STORE_FOLDER = join(REPOSITORY_ROOT, "store");

/** The demo page, and the address it is served at. */
const DEMO_BAG_ADDRESS = "https://www.amazon.com/dp/B0DEMO0002";
const DEMO_PAGE_FILE_BY_ADDRESS = new Map([[DEMO_BAG_ADDRESS, "demo-bag.html"]]);

/** The bag's card, wide and upright, in CSS pixels: the page's viewport and the card's size. */
export const BAG_CARD_SIZES = {
  wide: { width: 900, height: 440 },
  upright: { width: 600, height: 760 },
} as const;

/** What a shop puts beside the price, which No Sale must hide, and the price, which must stay. */
const FRAMING_SELECTORS = ["#bag-off", "#bag-was"] as const;
const PRICE_SELECTOR = ".priceToPay";

/** The pictures of the bag's page with No Sale, as PNG bytes at twice their CSS pixels. */
export interface PromoShots {
  readonly wide: Buffer;
  readonly upright: Buffer;
}

/** Thrown when the extension does not act on the demo page, so no video is made without it. */
class ExtensionNotActingError extends Error {
  override readonly name = "ExtensionNotActingError";
}

/** Open Chromium on a fresh profile, with the built extension, serving the demo page. */
async function openChromium(): Promise<BrowserContext> {
  const profileFolder = mkdtempSync(join(tmpdir(), "no-sale-promo-"));
  const context = await chromium.launchPersistentContext(profileFolder, {
    channel: "chromium",
    locale: "en-US",
    deviceScaleFactor: 2,
    args: [
      `--disable-extensions-except=${BUILT_EXTENSION_FOLDER}`,
      `--load-extension=${BUILT_EXTENSION_FOLDER}`,
    ],
  });
  await context.route("**/*", async (route) => {
    const requestAddress = route.request().url();
    const demoPageFile = DEMO_PAGE_FILE_BY_ADDRESS.get(requestAddress);
    if (requestAddress.startsWith("chrome-extension://")) {
      await route.continue();
      return;
    }
    if (demoPageFile === undefined) {
      await route.abort();
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "text/html; charset=utf-8",
      body: readFileSync(join(STORE_FOLDER, demoPageFile), "utf8"),
    });
  });
  return context;
}

/** Take the bag's page at a size, once the discount is hidden and the price is still there. */
async function pictureOfBag(
  context: BrowserContext,
  viewport: { width: number; height: number },
): Promise<Buffer> {
  const page = await context.newPage();
  await page.setViewportSize(viewport);
  await page.goto(DEMO_BAG_ADDRESS, { waitUntil: "load" });
  await page.waitForTimeout(400);
  for (const selector of FRAMING_SELECTORS) {
    if (await page.locator(selector).isVisible()) {
      throw new ExtensionNotActingError(`No Sale left ${selector}: run \`npm run build\`.`);
    }
  }
  if (!(await page.locator(PRICE_SELECTOR).isVisible())) {
    throw new ExtensionNotActingError("The price is gone from the demo page.");
  }
  return page.screenshot();
}

/** Take every picture the promo videos need. */
export async function takePromoShots(): Promise<PromoShots> {
  const context = await openChromium();
  try {
    return {
      wide: await pictureOfBag(context, BAG_CARD_SIZES.wide),
      upright: await pictureOfBag(context, BAG_CARD_SIZES.upright),
    };
  } finally {
    await context.close();
  }
}
