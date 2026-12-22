/**
 * Take the pictures No Sale's promo videos show, from the real, built extension (`dist/`), in
 * Playwright's Chromium: the made-up product page with No Sale, and the made-up search page
 * without and with it. As in `tools/make-store-images.ts`, the demo pages are served at amazon.com
 * addresses so the extension acts on them, and every other request is refused, so nothing reaches
 * Amazon. `tools/make-promo-videos.ts` frames them.
 */
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { type BrowserContext, chromium, type Page } from "playwright";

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

/** The viewports the pages are taken at, in CSS pixels. */
const PRODUCT_VIEWPORT = { width: 960, height: 480 };
const SEARCH_VIEWPORT = { width: 1120, height: 430 };

/** A box on a page, in its CSS pixels. */
export interface PageBox {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** The pictures, as PNG bytes at twice their CSS pixels. */
export interface PromoShots {
  readonly productWith: Buffer;
  readonly searchWithout: Buffer;
  readonly searchWith: Buffer;
  /** The product's title, price and details on the product page, as a box, to crop to. */
  readonly productPanelBox: PageBox;
  /** The first two results on the search page without No Sale, as one box, to crop to. */
  readonly searchCardsBox: PageBox;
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

/** Take every picture the promo videos need. */
export async function takePromoShots(): Promise<PromoShots> {
  const plainContext = await openChromium(false);
  const plainProduct = await pictureOfDemoPage(
    plainContext,
    DEMO_PRODUCT_ADDRESS,
    PRODUCT_VIEWPORT,
  );
  const productPanelBox = await plainProduct.page.locator("#ppd").boundingBox();
  if (productPanelBox === null) throw new ExtensionNotActingError("The demo page has no #ppd.");
  const plainSearch = await pictureOfDemoPage(plainContext, DEMO_SEARCH_ADDRESS, SEARCH_VIEWPORT);
  const searchCards = plainSearch.page.locator("[data-component-type='s-search-result']");
  const firstCardBox = await searchCards.nth(0).boundingBox();
  const secondCardBox = await searchCards.nth(1).boundingBox();
  if (firstCardBox === null || secondCardBox === null) {
    throw new ExtensionNotActingError("The demo search page has fewer than two results.");
  }
  const searchCardsBox: PageBox = {
    ...firstCardBox,
    width: secondCardBox.x + secondCardBox.width - firstCardBox.x,
  };
  await plainContext.close();

  const extensionContext = await openChromium(true);
  try {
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
    return {
      productWith: productWith.picture,
      searchWithout: plainSearch.picture,
      searchWith: searchWith.picture,
      productPanelBox,
      searchCardsBox,
    };
  } finally {
    await extensionContext.close();
  }
}
