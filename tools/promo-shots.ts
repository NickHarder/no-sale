/**
 * Take the pictures No Sale's promo videos show, from the real, built extension (`dist/`), in
 * Playwright's Chromium: the made-up product page without No Sale, with it, and with it switched
 * off from the popup; the made-up search page without and with it; and the popup before and after
 * its switch is pressed. As in `tools/make-store-images.ts`, the demo pages are served at
 * amazon.com addresses so the extension acts on them, and every other request is refused, so
 * nothing reaches Amazon. `tools/make-promo-videos.ts` frames them.
 */
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { type BrowserContext, chromium, type Page } from "playwright";

import { PAGES_CHANGED_COUNT_KEY } from "../src/pages-changed-count.ts";
import { PRODUCT_PAGES_FROM_SEARCH_COUNT_KEY, SEARCHES_COUNT_KEY } from "../src/search-counts.ts";

/** The repository's root, one folder above this tool. */
const REPOSITORY_ROOT = join(import.meta.dirname, "..");

/** The built extension, which `npm run build` writes. */
const BUILT_EXTENSION_FOLDER = join(REPOSITORY_ROOT, "dist");

/** Where the demo pages are. */
const STORE_FOLDER = join(REPOSITORY_ROOT, "store");

/** The demo pages, and the addresses they are served at. */
const DEMO_PRODUCT_ADDRESS = "https://www.amazon.com/dp/B0DEMO0001";
const DEMO_SEARCH_ADDRESS = "https://www.amazon.com/s?k=kettle";
const DEMO_PAGE_FILE_BY_ADDRESS = new Map([
  [DEMO_PRODUCT_ADDRESS, "demo-product.html"],
  [DEMO_SEARCH_ADDRESS, "demo-search.html"],
]);

/** The counts the popup shows: a few weeks of shopping. */
const POPUP_DEMO_COUNTS = {
  [PAGES_CHANGED_COUNT_KEY]: 37,
  [SEARCHES_COUNT_KEY]: 12,
  [PRODUCT_PAGES_FROM_SEARCH_COUNT_KEY]: 30,
};

/** The viewports the pages are taken at, in CSS pixels. */
const PRODUCT_VIEWPORT = { width: 960, height: 480 };
const SEARCH_VIEWPORT = { width: 1120, height: 430 };

/** The popup's width, in CSS pixels (18rem). */
const POPUP_WIDTH_PIXELS = 320;

/** A point on a picture, in its CSS pixels. */
export interface PicturePoint {
  readonly x: number;
  readonly y: number;
}

/** The pictures, as PNG bytes at twice their CSS pixels. */
export interface PromoShots {
  readonly productWithout: Buffer;
  readonly productWith: Buffer;
  readonly productSwitchedOff: Buffer;
  readonly searchWithout: Buffer;
  readonly searchWith: Buffer;
  readonly popupOn: Buffer;
  readonly popupOff: Buffer;
  /** The popup's size, in CSS pixels, and the middle of its switch. */
  readonly popupSize: { readonly width: number; readonly height: number };
  readonly switchCentre: PicturePoint;
  /** The sale framing on the product page without No Sale: the badge, the savings and the "was" price, each as a box. */
  readonly saleFramingBoxes: readonly { x: number; y: number; width: number; height: number }[];
  /** The product's title, price and details on the product page, as a box, to crop to. */
  readonly productPanelBox: { x: number; y: number; width: number; height: number };
}

/** Thrown when the extension does not act on the demo page, so no video is made without it. */
class ExtensionNotActingError extends Error {
  override readonly name = "ExtensionNotActingError";
}

/** Open Chromium on a fresh profile, with the built extension or without, serving the demo pages. */
async function openChromium(withExtension: boolean): Promise<BrowserContext> {
  const profileFolder = mkdtempSync(join(tmpdir(), "no-sale-promo-"));
  const extensionArguments = withExtension
    ? [
        `--disable-extensions-except=${BUILT_EXTENSION_FOLDER}`,
        `--load-extension=${BUILT_EXTENSION_FOLDER}`,
      ]
    : [];
  const context = await chromium.launchPersistentContext(profileFolder, {
    channel: "chromium",
    locale: "en-US",
    deviceScaleFactor: 2,
    args: extensionArguments,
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

/** Open a demo page at a viewport and take it whole. */
async function pictureOfDemoPage(
  context: BrowserContext,
  address: string,
  viewport: { width: number; height: number },
): Promise<{ page: Page; picture: Buffer }> {
  const page = await context.newPage();
  await page.setViewportSize(viewport);
  await page.goto(address, { waitUntil: "load" });
  await page.waitForTimeout(400);
  const picture = await page.screenshot();
  return { page, picture };
}

/** The boxes of the sale framing on the plain product page: the badge, the savings, the "was" price. */
async function saleFramingBoxesOf(
  page: Page,
): Promise<{ x: number; y: number; width: number; height: number }[]> {
  const selectors = [".dealBadge", ".savingsPercentage", ".basisPrice"];
  const boxes = await Promise.all(
    selectors.map((selector) => page.locator(selector).first().boundingBox()),
  );
  return boxes.flatMap((box) => (box === null ? [] : [box]));
}

/** Read the extension's id from its service worker. */
async function extensionIdOf(context: BrowserContext): Promise<string> {
  const [runningWorker] = context.serviceWorkers();
  const backgroundWorker = runningWorker ?? (await context.waitForEvent("serviceworker"));
  return new URL(backgroundWorker.url()).host;
}

/** Take a popup, its full height, after a moment for its words. */
async function pictureOfPopup(popup: Page): Promise<Buffer> {
  await popup.mouse.move(0, 0);
  await popup.waitForTimeout(300);
  const bodyHeightPixels = await popup.evaluate(() => document.body.scrollHeight);
  return popup.screenshot({
    clip: { x: 0, y: 0, width: POPUP_WIDTH_PIXELS, height: bodyHeightPixels },
  });
}

/** Take every picture the promo videos need. */
export async function takePromoShots(): Promise<PromoShots> {
  const plainContext = await openChromium(false);
  const plainProduct = await pictureOfDemoPage(
    plainContext,
    DEMO_PRODUCT_ADDRESS,
    PRODUCT_VIEWPORT,
  );
  const saleFramingBoxes = await saleFramingBoxesOf(plainProduct.page);
  const productPanelBox = await plainProduct.page.locator("#ppd").boundingBox();
  if (productPanelBox === null) throw new ExtensionNotActingError("The demo page has no #ppd.");
  const plainSearch = await pictureOfDemoPage(plainContext, DEMO_SEARCH_ADDRESS, SEARCH_VIEWPORT);
  await plainContext.close();

  const extensionContext = await openChromium(true);
  try {
    const extensionId = await extensionIdOf(extensionContext);
    const productWith = await pictureOfDemoPage(
      extensionContext,
      DEMO_PRODUCT_ADDRESS,
      PRODUCT_VIEWPORT,
    );
    if (productWith.picture.equals(plainProduct.picture)) {
      throw new ExtensionNotActingError(
        "No Sale did not change the demo page: run `npm run build`.",
      );
    }
    const searchWith = await pictureOfDemoPage(
      extensionContext,
      DEMO_SEARCH_ADDRESS,
      SEARCH_VIEWPORT,
    );

    const popup = await extensionContext.newPage();
    await popup.setViewportSize({ width: POPUP_WIDTH_PIXELS, height: 600 });
    await popup.goto(`chrome-extension://${extensionId}/popup.html`);
    await popup.evaluate(async (stored) => {
      await chrome.storage.local.set(stored);
    }, POPUP_DEMO_COUNTS);
    await popup.reload();
    await popup.waitForFunction(() => document.querySelector("#count")?.textContent !== "");
    const popupOn = await pictureOfPopup(popup);
    const popupHeightPixels = await popup.evaluate(() => document.body.scrollHeight);
    const switchBox = await popup.locator("#switch").boundingBox();
    if (switchBox === null) throw new ExtensionNotActingError("The popup has no switch.");
    await popup.locator("#switch").click();
    await popup.waitForFunction(
      () => document.querySelector("#switch")?.getAttribute("aria-checked") === "false",
    );
    const popupOff = await pictureOfPopup(popup);
    // The open product tab changes at once when the switch is turned off.
    await productWith.page.bringToFront();
    await productWith.page.waitForTimeout(600);
    const productSwitchedOff = await productWith.page.screenshot();
    return {
      productWithout: plainProduct.picture,
      productWith: productWith.picture,
      productSwitchedOff,
      searchWithout: plainSearch.picture,
      searchWith: searchWith.picture,
      popupOn,
      popupOff,
      popupSize: { width: POPUP_WIDTH_PIXELS, height: popupHeightPixels },
      switchCentre: {
        x: switchBox.x + switchBox.width / 2,
        y: switchBox.y + switchBox.height / 2,
      },
      saleFramingBoxes,
      productPanelBox,
    };
  } finally {
    await extensionContext.close();
  }
}
