/**
 * Draw the Chrome Web Store images into `store/images/` from the real, built extension, in the
 * family's shared frames (`tools/store-frames.ts`, the same file in Plot Armor and Plainlink) and
 * in the brand guide's order: (1) the effect, a product page with one price; (2) a product
 * page without and with No Sale; (3) search results; (4) control, the popup switched off
 * for one shop
 * beside the page with its labels back; (5) privacy, the closing line over four short facts. Then
 * the 440x280 small promo tile and the 1400x560 marquee tile, name and icon only. The shop pages are the
 * made-up `store/demo-product.html` and `store/demo-search.html`, served at amazon.com addresses so
 * the extension acts on them (Amazon's rules are the fullest, so the demo pages copy its markup);
 * every other request is refused, so nothing reaches Amazon. The look
 * is the family's brand guide: cream paper, dark ink for words, and No Sale's terracotta.
 *
 * Run after `npm run build`: `node tools/make-store-images.ts` (needs Playwright's Chromium).
 */
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { type BrowserContext, chromium, type Page } from "playwright";

import { PAGES_CHANGED_COUNT_KEY } from "../src/pages-changed-count.ts";
import { SHOP_DISPLAY_NAMES, SHOPS } from "../src/shops.ts";
import { SHOPS_OFF_KEY } from "../src/shops-off.ts";
import {
  beforeAfterPictures,
  cardPicture,
  type FamilyMember,
  familyClosingLine,
  familyFontFaceCss,
  marqueeTilePage,
  marqueeTileSizeInPixels,
  pictureAreaHeightInPixels,
  privacyFactsPicture,
  screenshotPage,
  screenshotSizeInPixels,
  smallTilePage,
  smallTileSizeInPixels,
} from "./store-frames.ts";

/** The repository's root, one folder above this tool. */
const REPOSITORY_ROOT = join(import.meta.dirname, "..");

/** The built extension, which `npm run build` writes. */
const BUILT_EXTENSION_FOLDER = join(REPOSITORY_ROOT, "dist");

/** Where the demo pages are, and where the images go. */
const STORE_FOLDER = join(REPOSITORY_ROOT, "store");
const STORE_IMAGES_FOLDER = join(STORE_FOLDER, "images");

/** No Sale's deep accent, as in `src/icons/icon.svg`. */
const ACCENT_COLOR = "#a33b27";
/** No Sale's peach, the stroke that takes the "was" price away. */
const BRIGHT_ACCENT_COLOR = "#f2b8a0";

/** The popup's width in CSS pixels (`src/popup.html`). */
const POPUP_WIDTH_PIXELS = 320;

/** The demo pages, and the addresses they are served at. */
const DEMO_PRODUCT_ADDRESS = "https://www.amazon.com/dp/B0DEMO0001";
const DEMO_SEARCH_ADDRESS = "https://www.amazon.com/s?k=kettle";
const DEMO_PAGE_FILE_BY_ADDRESS = new Map([
  [DEMO_PRODUCT_ADDRESS, "demo-product.html"],
  [DEMO_SEARCH_ADDRESS, "demo-search.html"],
]);

/** What the popup's screenshot shows: a few weeks of shopping, and No Sale off for one shop. */
const POPUP_DEMO_STORAGE = {
  [PAGES_CHANGED_COUNT_KEY]: 37,
  [SHOPS_OFF_KEY]: ["amazon"],
};

/** Pictures inside a frame are taken at twice their size, so they stay sharp when framed. */
const PICTURE_SCALE_FACTOR = 2;

/** Thrown when the extension does not load, so no image is drawn without it. */
class ExtensionNotLoadedError extends Error {
  override readonly name = "ExtensionNotLoadedError";
}

/** Open Chromium on a fresh profile, with the built extension or without, serving the demo pages. */
async function openChromium(withExtension: boolean): Promise<BrowserContext> {
  const profileFolder = mkdtempSync(join(tmpdir(), "no-sale-store-"));
  const extensionArguments = withExtension
    ? [
        `--disable-extensions-except=${BUILT_EXTENSION_FOLDER}`,
        `--load-extension=${BUILT_EXTENSION_FOLDER}`,
      ]
    : [];
  const context = await chromium.launchPersistentContext(profileFolder, {
    channel: "chromium",
    locale: "en-US",
    deviceScaleFactor: PICTURE_SCALE_FACTOR,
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
    const demoPageHtml = readFileSync(join(STORE_FOLDER, demoPageFile), "utf8");
    await route.fulfill({
      status: 200,
      contentType: "text/html; charset=utf-8",
      body: demoPageHtml,
    });
  });
  return context;
}

/** Open a demo page and take the element a selector names, as a PNG. */
async function pictureOfDemoPage(
  context: BrowserContext,
  address: string,
  viewport: { width: number; height: number },
  selector: string,
): Promise<Buffer> {
  const page = await context.newPage();
  await page.setViewportSize(viewport);
  await page.goto(address, { waitUntil: "load" });
  await page.waitForTimeout(300);
  const picture = await page.locator(selector).screenshot();
  await page.close();
  return picture;
}

/**
 * Take the part of the demo product page that No Sale changes, from the title down to the other
 * sellers' line, without the photo and the details, so the prices read at the store's half size.
 */
async function pictureOfPriceArea(context: BrowserContext): Promise<Buffer> {
  const page = await context.newPage();
  await page.setViewportSize({ width: 720, height: 600 });
  await page.goto(DEMO_PRODUCT_ADDRESS, { waitUntil: "load" });
  await page.waitForTimeout(300);
  const panelBox = await page.locator("#ppd").boundingBox();
  const offersBox = await page.locator(".offers").boundingBox();
  if (panelBox === null || offersBox === null) {
    throw new Error("The demo product page has no price area.");
  }
  const marginPixels = 16;
  const picture = await page.screenshot({
    clip: {
      x: panelBox.x - marginPixels,
      y: panelBox.y - marginPixels,
      width: panelBox.width + marginPixels * 2,
      // The first detail starts 10 pixels under the sellers' line.
      height: offersBox.y + offersBox.height + 10 - panelBox.y + marginPixels,
    },
  });
  await page.close();
  return picture;
}

/** Read `chrome.runtime.id` in the extension's isolated world on the demo product page. */
async function idFromIsolatedWorld(context: BrowserContext): Promise<string> {
  const page = await context.newPage();
  const session = await context.newCDPSession(page);
  const executionContexts: { id: number; name: string; auxData?: { type?: string } }[] = [];
  session.on("Runtime.executionContextCreated", (event) => {
    executionContexts.push(event.context);
  });
  await session.send("Runtime.enable");
  await page.goto(DEMO_PRODUCT_ADDRESS, { waitUntil: "load" });
  const extensionWorld = executionContexts.find(
    (executionContext) =>
      executionContext.auxData?.type === "isolated" && executionContext.name === "No Sale",
  );
  if (extensionWorld === undefined) {
    throw new ExtensionNotLoadedError("No Sale did not load: run `npm run build` first.");
  }
  const evaluation = await session.send("Runtime.evaluate", {
    expression: "chrome.runtime.id",
    contextId: extensionWorld.id,
    returnByValue: true,
  });
  await session.detach();
  await page.close();
  return String(evaluation.result.value);
}

/**
 * Open the popup over the demo product page, with No Sale turned off for that one shop, and take
 * it whole, as a PNG.
 */
async function pictureOfPopupOffForShop(
  context: BrowserContext,
  extensionId: string,
): Promise<Buffer> {
  const shopPage = await context.newPage();
  await shopPage.goto(DEMO_PRODUCT_ADDRESS, { waitUntil: "load" });
  const popup = await context.newPage();
  await popup.setViewportSize({ width: POPUP_WIDTH_PIXELS, height: 600 });
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  await popup.evaluate(async (stored) => {
    await chrome.storage.local.set(stored);
  }, POPUP_DEMO_STORAGE);
  // The popup asks the tab in front which shop it is, so the shop's page comes to the front.
  await shopPage.bringToFront();
  await popup.reload();
  await popup.locator("#shop-row").waitFor({ state: "visible" });
  await popup.bringToFront();
  const bodyHeightPixels = await popup.evaluate(() => document.body.scrollHeight);
  const picture = await popup.screenshot({
    clip: { x: 0, y: 0, width: POPUP_WIDTH_PIXELS, height: bodyHeightPixels },
  });
  await popup.close();
  await shopPage.close();
  return picture;
}

/** A PNG as a data address, for an `<img>`. */
function dataAddressOf(pngBytes: Buffer): string {
  return `data:image/png;base64,${pngBytes.toString("base64")}`;
}

/** Draw one page of HTML at a size and return it as a PNG, once its pinned font has loaded. */
async function drawImage(
  page: Page,
  size: { readonly width: number; readonly height: number },
  pageHtml: string,
): Promise<Buffer> {
  await page.setViewportSize(size);
  await page.setContent(pageHtml);
  await page.evaluate(() => document.fonts.ready);
  const image = await page.screenshot();
  return image;
}

/** Write one image into `store/images/`. */
function writeStoreImage(fileName: string, image: Buffer): void {
  writeFileSync(join(STORE_IMAGES_FOLDER, fileName), image);
  console.log(`store/images/${fileName}`);
}

/** The part of the demo product page that shows the product and its price. */
const PRODUCT_SELECTOR = "#product";

/** The part of the demo search page that shows its cards: two, at the width it is taken. */
const SEARCH_SELECTOR = ".s-main-slot";

/**
 * No Sale's signature picture for the marquee: the "was" price struck by the peach stroke and
 * falling away, the price staying.
 */
function struckPriceHtml(): string {
  return `<div style="position:relative;width:640px;height:400px;background:#fff;border-radius:28px;
    box-shadow:0 24px 60px rgba(0,0,0,.28);font-family:'Family Inter',sans-serif">
    <div style="position:absolute;left:70px;top:58px;transform:translate(26px,26px) rotate(7deg);opacity:.55">
      <div style="font-size:84px;font-weight:600;color:#6b6f7b;letter-spacing:-2px">$79.99</div>
      <div style="position:absolute;left:-18px;right:-18px;top:46px;height:16px;border-radius:16px;
        background:${BRIGHT_ACCENT_COLOR};box-shadow:0 0 22px ${BRIGHT_ACCENT_COLOR};transform:rotate(4deg)"></div>
    </div>
    <div style="position:absolute;left:70px;bottom:52px;font-size:148px;font-weight:800;letter-spacing:-5px;
      color:#1f2430;line-height:1">$49.99</div>
  </div>`;
}

/** Draw every store image. */
async function main(): Promise<void> {
  mkdirSync(STORE_IMAGES_FOLDER, { recursive: true });
  const plainContext = await openChromium(false);
  const productWithoutPicture = await pictureOfDemoPage(
    plainContext,
    DEMO_PRODUCT_ADDRESS,
    { width: 720, height: 600 },
    PRODUCT_SELECTOR,
  );
  const priceAreaWithoutPicture = await pictureOfPriceArea(plainContext);
  await plainContext.close();

  const extensionContext = await openChromium(true);
  const extensionId = await idFromIsolatedWorld(extensionContext);
  const productWithPicture = await pictureOfDemoPage(
    extensionContext,
    DEMO_PRODUCT_ADDRESS,
    { width: 720, height: 600 },
    PRODUCT_SELECTOR,
  );
  const priceAreaWithPicture = await pictureOfPriceArea(extensionContext);
  const searchWithPicture = await pictureOfDemoPage(
    extensionContext,
    DEMO_SEARCH_ADDRESS,
    { width: 760, height: 600 },
    SEARCH_SELECTOR,
  );
  const offPopupPicture = await pictureOfPopupOffForShop(extensionContext, extensionId);
  await extensionContext.close();

  const drawingBrowser = await chromium.launch();
  const drawingPage = await drawingBrowser.newPage({ deviceScaleFactor: 1 });
  const iconSvgText = readFileSync(join(REPOSITORY_ROOT, "src/icons/icon.svg"), "utf8");
  const iconAddress = `data:image/svg+xml;base64,${Buffer.from(iconSvgText).toString("base64")}`;
  const noSale: FamilyMember = {
    name: "No Sale",
    deepAccent: ACCENT_COLOR,
    iconDataUrl: iconAddress,
  };
  const fontFaceCss = familyFontFaceCss(REPOSITORY_ROOT);
  const shopNames = SHOPS.map((shop) => SHOP_DISPLAY_NAMES[shop]);
  const shopList = `${shopNames.slice(0, -1).join(", ")} and ${shopNames.at(-1) ?? ""}`;

  writeStoreImage(
    "screenshot-1-effect.png",
    await drawImage(
      drawingPage,
      screenshotSizeInPixels,
      screenshotPage(
        fontFaceCss,
        "Is it worth $49.99? That’s the only question.",
        null,
        cardPicture(
          dataAddressOf(productWithPicture),
          1120,
          pictureAreaHeightInPixels.headlineOnly,
        ),
      ),
    ),
  );
  writeStoreImage(
    "screenshot-2-before-after.png",
    await drawImage(
      drawingPage,
      screenshotSizeInPixels,
      screenshotPage(
        fontFaceCss,
        "Same bag. Same price. No pitch.",
        "The “was” price, % off and deal badge go. A cheaper seller gets a plain line.",
        beforeAfterPictures(
          noSale,
          dataAddressOf(priceAreaWithoutPicture),
          dataAddressOf(priceAreaWithPicture),
          pictureAreaHeightInPixels.withSubline,
        ),
      ),
    ),
  );
  writeStoreImage(
    "screenshot-3-search.png",
    await drawImage(
      drawingPage,
      screenshotSizeInPixels,
      screenshotPage(
        fontFaceCss,
        "One plain price on every result.",
        `On ${shopList}.`,
        cardPicture(dataAddressOf(searchWithPicture), 1120, pictureAreaHeightInPixels.withSubline),
      ),
    ),
  );
  writeStoreImage(
    "screenshot-4-control.png",
    await drawImage(
      drawingPage,
      screenshotSizeInPixels,
      screenshotPage(
        fontFaceCss,
        "Want the labels back? One click.",
        "Everywhere, or on one shop. Open tabs change at once.",
        `<div style="display:flex;gap:36px;align-items:center">
          ${cardPicture(dataAddressOf(offPopupPicture), POPUP_WIDTH_PIXELS * 1.5, pictureAreaHeightInPixels.withSubline)}
          ${cardPicture(dataAddressOf(productWithoutPicture), 640, pictureAreaHeightInPixels.withSubline)}
        </div>`,
      ),
    ),
  );
  writeStoreImage(
    "screenshot-5-privacy.png",
    await drawImage(
      drawingPage,
      screenshotSizeInPixels,
      screenshotPage(
        fontFaceCss,
        familyClosingLine,
        null,
        privacyFactsPicture(noSale, [
          "No account.",
          "No analytics, no server.",
          "Runs on six shops’ sites only.",
          "One permission: to keep your settings.",
        ]),
      ),
    ),
  );
  writeStoreImage(
    "promo-tile-440x280.png",
    await drawImage(drawingPage, smallTileSizeInPixels, smallTilePage(fontFaceCss, noSale)),
  );
  writeStoreImage(
    "marquee-tile-1400x560.png",
    await drawImage(
      drawingPage,
      marqueeTileSizeInPixels,
      marqueeTilePage(fontFaceCss, noSale, struckPriceHtml()),
    ),
  );
  await drawingBrowser.close();
}

await main();
