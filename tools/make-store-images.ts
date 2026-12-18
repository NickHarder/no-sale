/**
 * Draw the Chrome Web Store images into `store/images/` from the real, built extension: five
 * 1280x800 screenshots (a product page without and with No Sale, search results with it, the
 * popup, the popup switched off, and the privacy promise), the 440x280 small promo tile and the 1400x560 marquee tile. The shop pages are the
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
import { PRODUCT_PAGES_FROM_SEARCH_COUNT_KEY, SEARCHES_COUNT_KEY } from "../src/search-counts.ts";
import { DEFAULT_SWITCH_STATE, SWITCH_STATE_KEY, turnedOff } from "../src/settings.ts";

/** The repository's root, one folder above this tool. */
const REPOSITORY_ROOT = join(import.meta.dirname, "..");

/** The built extension, which `npm run build` writes. */
const BUILT_EXTENSION_FOLDER = join(REPOSITORY_ROOT, "dist");

/** Where the demo pages are, and where the images go. */
const STORE_FOLDER = join(REPOSITORY_ROOT, "store");
const STORE_IMAGES_FOLDER = join(STORE_FOLDER, "images");

/** The family's paper and ink, and No Sale's deep accent, as in `src/icons/icon.svg`. */
const PAPER_COLOR = "#f5f1e8";
const INK_COLOR = "#1f2430";
const ACCENT_COLOR = "#a33b27";

/** The line every listing of the family closes on. */
const CLOSING_LINE = "Nothing leaves your browser.";

/** The demo pages, and the addresses they are served at. */
const DEMO_PRODUCT_ADDRESS = "https://www.amazon.com/dp/B0DEMO0001";
const DEMO_SEARCH_ADDRESS = "https://www.amazon.com/s?k=kettle";
const DEMO_PAGE_FILE_BY_ADDRESS = new Map([
  [DEMO_PRODUCT_ADDRESS, "demo-product.html"],
  [DEMO_SEARCH_ADDRESS, "demo-search.html"],
]);

/** The counts the popup shows in its screenshot: a few weeks of shopping. */
const POPUP_DEMO_COUNTS = {
  [PAGES_CHANGED_COUNT_KEY]: 37,
  [SEARCHES_COUNT_KEY]: 12,
  [PRODUCT_PAGES_FROM_SEARCH_COUNT_KEY]: 30,
};

/** Sizes the store asks for, in pixels. */
const SCREENSHOT_SIZE = { width: 1280, height: 800 };
const SMALL_TILE_SIZE = { width: 440, height: 280 };
const MARQUEE_TILE_SIZE = { width: 1400, height: 560 };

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

/** How long the switched-off popup's demo has been off: two days and three hours. */
const DEMO_OFF_MILLISECONDS = (2 * 24 + 3) * 60 * 60 * 1000;

/**
 * Open the popup with the demo counts, on or switched off for a while, and take it whole, as a
 * PNG.
 */
async function pictureOfPopup(
  context: BrowserContext,
  extensionId: string,
  isSwitchedOff = false,
): Promise<Buffer> {
  const page = await context.newPage();
  await page.setViewportSize({ width: 288, height: 600 });
  await page.goto(`chrome-extension://${extensionId}/popup.html`);
  const offSwitch = isSwitchedOff
    ? {
        [SWITCH_STATE_KEY]: turnedOff(DEFAULT_SWITCH_STATE, Date.now() - DEMO_OFF_MILLISECONDS),
      }
    : {};
  await page.evaluate(
    async (stored) => {
      await chrome.storage.local.set(stored);
    },
    { ...POPUP_DEMO_COUNTS, ...offSwitch },
  );
  await page.reload();
  await page.waitForFunction(() => document.querySelector("#count")?.textContent !== "");
  const bodyHeightPixels = await page.evaluate(() => document.body.scrollHeight);
  const picture = await page.screenshot({
    clip: { x: 0, y: 0, width: 288, height: bodyHeightPixels },
  });
  await page.close();
  return picture;
}

/** A PNG as a data address, for an `<img>`. */
function dataAddressOf(pngBytes: Buffer): string {
  return `data:image/png;base64,${pngBytes.toString("base64")}`;
}

/** The style every image shares. */
const SHARED_STYLE = `
  html, body { margin: 0; }
  body { background: ${PAPER_COLOR}; color: ${INK_COLOR}; font-family: Inter, system-ui, sans-serif;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    box-sizing: border-box; overflow: hidden; }
  .caption { font-size: 40px; font-weight: 750; letter-spacing: -0.5px; text-align: center; }
  .note { font-size: 22px; font-weight: 500; opacity: .8; text-align: center; }
  .shot { border-radius: 12px; box-shadow: 0 14px 40px rgba(31, 36, 48, .16); background: #fff; display: block; }
  .pair { display: flex; gap: 36px; align-items: flex-start; }
  .label { display: inline-block; font-size: 18px; font-weight: 700; color: #fff; border-radius: 8px;
    padding: 6px 14px; margin-bottom: 12px; }
`;

/** Draw one page of HTML at a size and return it as a PNG, at one device pixel per CSS pixel. */
async function drawImage(
  page: Page,
  size: { width: number; height: number },
  bodyHtml: string,
): Promise<Buffer> {
  await page.setViewportSize(size);
  await page.setContent(
    `<!doctype html><html lang="en"><meta charset="utf-8"><style>${SHARED_STYLE}
      body { width: ${size.width}px; height: ${size.height}px; }</style><body>${bodyHtml}</body></html>`,
  );
  await page.waitForLoadState("load");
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

/** The part of the demo search page that shows its three cards. */
const SEARCH_SELECTOR = ".s-main-slot";

/** Draw every store image. */
async function main(): Promise<void> {
  mkdirSync(STORE_IMAGES_FOLDER, { recursive: true });
  const plainContext = await openChromium(false);
  const productWithoutPicture = await pictureOfDemoPage(
    plainContext,
    DEMO_PRODUCT_ADDRESS,
    { width: 960, height: 600 },
    PRODUCT_SELECTOR,
  );
  await plainContext.close();

  const extensionContext = await openChromium(true);
  const extensionId = await idFromIsolatedWorld(extensionContext);
  const productWithPicture = await pictureOfDemoPage(
    extensionContext,
    DEMO_PRODUCT_ADDRESS,
    { width: 960, height: 600 },
    PRODUCT_SELECTOR,
  );
  const searchWithPicture = await pictureOfDemoPage(
    extensionContext,
    DEMO_SEARCH_ADDRESS,
    { width: 1120, height: 600 },
    SEARCH_SELECTOR,
  );
  const popupPicture = await pictureOfPopup(extensionContext, extensionId);
  const offPopupPicture = await pictureOfPopup(extensionContext, extensionId, true);
  await extensionContext.close();

  const drawingBrowser = await chromium.launch();
  const drawingPage = await drawingBrowser.newPage({ deviceScaleFactor: 1 });
  const iconSvgText = readFileSync(join(REPOSITORY_ROOT, "src/icons/icon.svg"), "utf8");
  const iconAddress = `data:image/svg+xml;base64,${Buffer.from(iconSvgText).toString("base64")}`;

  writeStoreImage(
    "screenshot-1-before-after.png",
    await drawImage(
      drawingPage,
      SCREENSHOT_SIZE,
      `<div class="caption" style="margin-bottom:34px">See the price, not the discount.</div>
      <div class="pair">
        <div><span class="label" style="background:#8a8f98">Without No Sale</span>
          <img class="shot" src="${dataAddressOf(productWithoutPicture)}" style="width:560px"></div>
        <div><span class="label" style="background:${ACCENT_COLOR}">With No Sale</span>
          <img class="shot" src="${dataAddressOf(productWithPicture)}" style="width:560px"></div>
      </div>`,
    ),
  );
  writeStoreImage(
    "screenshot-2-search.png",
    await drawImage(
      drawingPage,
      SCREENSHOT_SIZE,
      `<div class="caption">Search results show one price each.</div>
      <div class="note" style="margin:10px 0 28px">On Amazon, Walmart, Target, Best Buy, eBay and Etsy.</div>
      <img class="shot" src="${dataAddressOf(searchWithPicture)}" style="width:1120px">`,
    ),
  );
  writeStoreImage(
    "screenshot-3-popup.png",
    await drawImage(
      drawingPage,
      SCREENSHOT_SIZE,
      `<div style="display:flex;align-items:center;gap:80px">
        <img class="shot" src="${dataAddressOf(popupPicture)}" style="width:432px">
        <div style="max-width:520px;text-align:left">
          <div class="caption" style="text-align:left">One switch.</div>
          <div class="note" style="text-align:left;margin-top:16px">Turn it off to see the discount
            again. ${CLOSING_LINE}</div>
        </div>
      </div>`,
    ),
  );
  writeStoreImage(
    "screenshot-4-switched-off.png",
    await drawImage(
      drawingPage,
      SCREENSHOT_SIZE,
      `<div style="display:flex;align-items:center;gap:80px">
        <div style="max-width:520px;text-align:left">
          <div class="caption" style="text-align:left">Off when you want it.</div>
          <div class="note" style="text-align:left;margin-top:16px">Open shop tabs change at once,
            the toolbar icon says “off”, and the popup says for how long.</div>
        </div>
        <img class="shot" src="${dataAddressOf(offPopupPicture)}" style="width:432px">
      </div>`,
    ),
  );
  writeStoreImage(
    "screenshot-5-privacy.png",
    await drawImage(
      drawingPage,
      SCREENSHOT_SIZE,
      `<img src="${iconAddress}" width="160" height="160" alt="">
      <div class="caption" style="font-size:56px;margin-top:36px">${CLOSING_LINE}</div>
      <div class="note" style="margin-top:20px;max-width:760px;line-height:1.5">No account, no
        analytics, no server. No Sale runs only on the six shops it works on and keeps a switch and a
        few counts on your computer.</div>`,
    ),
  );
  writeStoreImage(
    "promo-tile-440x280.png",
    await drawImage(
      drawingPage,
      SMALL_TILE_SIZE,
      `<div style="display:flex;align-items:center;gap:22px;padding:0 34px">
        <img src="${iconAddress}" width="104" height="104" alt="">
        <div><div style="font-size:38px;font-weight:800">No Sale</div>
          <div style="font-size:17px;font-weight:500;line-height:1.4;margin-top:8px">Shop prices, without
            the discount. ${CLOSING_LINE}</div></div>
      </div>`,
    ),
  );
  writeStoreImage(
    "marquee-tile-1400x560.png",
    await drawImage(
      drawingPage,
      MARQUEE_TILE_SIZE,
      `<div style="display:flex;align-items:center;gap:56px;padding:0 72px">
        <img src="${iconAddress}" width="200" height="200" alt="">
        <div style="max-width:520px"><div style="font-size:64px;font-weight:800">No Sale</div>
          <div style="font-size:26px;font-weight:500;line-height:1.4;margin-top:12px">Judge the price,
            not the discount. ${CLOSING_LINE}</div></div>
        <img class="shot" src="${dataAddressOf(productWithPicture)}" style="width:520px;margin-left:24px">
      </div>
      <div style="position:absolute;left:0;right:0;bottom:0;height:10px;background:${ACCENT_COLOR}"></div>`,
    ),
  );
  await drawingBrowser.close();
}

await main();
