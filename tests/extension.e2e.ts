/**
 * The extension end to end, as built in `dist/`, in Playwright's Chromium, on every saved page served
 * at its Amazon address (every other request but the extension's own files is aborted, so no test
 * reaches Amazon).
 *
 * - EV-04, not at the first paint: no framing element is visible when the parser inserts it, nor
 *   at the first frame (the audit's PERF-01).
 * - EV-02: none is visible after load.
 * - EV-01: the price paid reads as it does without the extension, every card's included; EV-03:
 *   the product's own part of the page with no sale shows exactly the text it shows without the
 *   extension (its carousels' savings of other products are hidden, as on every page).
 * - EV-05: the count in `chrome.storage.local` is one after a sale page on a fresh profile, and
 *   stays at none after the page with no sale, whatever its carousels show (NS-01).
 * - EV-08: the toolbar switch, end to end.
 * - EV-09: deal badges hidden with the rest, and nothing shown when Amazon redraws the price block
 *   and the badge after load, as it does when a size or colour is picked.
 * - EV-10: search cards, and a card added after load, as the page adds them on scroll.
 * - DV-09: the carousels' cards, sponsored or not, and the sponsored carousels inside the search
 *   results, the same way.
 * - The wireframes' accessibility floor, in Chromium itself: no screen reader's copy of a "was"
 *   price is left ("List Price: $219.99", "List: $88.95"), and no link the rules emptied is left
 *   for Tab to stop on.
 */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { type BrowserContext, chromium, type Page } from "playwright";
import { describe, it } from "vitest";

import { type SavedPage, savedPageHtml, savedPages } from "./saved-pages.ts";
import { SHOP_PAGE_COPIES, shopPageCopyAddress } from "./shop-page-copies.ts";

/** The built extension, which `npm run e2e` writes before this test runs. */
const BUILT_EXTENSION_FOLDER = join(import.meta.dirname, "..", "dist");

/** The extension's name, as the manifest gives it and Chrome names its isolated world. */
const EXTENSION_NAME = "No Sale";

/**
 * The framing a shopper must not see: in a price block with its price paid, struck prices, and in
 * every carousel, sponsored or not, and the search results, struck prices, shares saved and deal
 * badges (DV-09).
 */
const FRAMING_SELECTOR = [
  "#corePriceDisplay_desktop_feature_div:has(.priceToPay) .basisPrice",
  "#corePriceDisplay_desktop_feature_div:has(.priceToPay) .basisPriceLegalMessage",
  "#corePriceDisplay_desktop_feature_div:has(.priceToPay) .savingsPercentage",
  "#ppd .a-text-price[data-a-strike='true']",
  "#ppd .dealBadge[data-csa-c-owner='DealsX']",
  "[id^='sims-'] :is(.a-text-price[data-a-strike='true'], .a-text-strike)",
  "[id^='sims-'] [class*='apex-savings-percent']",
  "[id^='sims-'] :is([id$='_dealsXbadge-badge'], [class*='savingsRioCompliantBadgeWrapper'])",
  ".s-main-slot .a-text-price[data-a-strike='true']",
  ".s-main-slot .a-badge[data-a-badge-type='deal']",
].join(", ");

/** The prices paid: a product page's, and each card's, in the carousels and the search results. */
const PRICE_PAID_SELECTOR =
  ".priceToPay, :is([id^='sims-'], .s-main-slot) .a-price:not(.a-text-price)";

/** How long the count is waited for after load, in milliseconds. */
const COUNT_WAIT_MILLISECONDS = 5000;

/**
 * Runs in the page's own world before its HTML is parsed: it records the text of each framing
 * element that is visible when the parser inserts it, and at the first frame.
 */
const FIRST_PAINT_RECORDER = `
(() => {
  const framingSelector = ${JSON.stringify(FRAMING_SELECTOR)};
  const record = { visibleAtInsertion: [], visibleAtFirstFrame: [], insertedCount: 0, firstFrameSeen: false };
  window.noSaleFirstPaint = record;
  const noteIfVisible = (element, list) => {
    if (element.checkVisibility()) {
      list.push(element.textContent.replace(/\\s+/g, " ").trim().slice(0, 60));
    }
  };
  new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (!(node instanceof Element)) continue;
        const inserted = node.matches(framingSelector) ? [node] : [];
        inserted.push(...node.querySelectorAll(framingSelector));
        for (const element of inserted) {
          record.insertedCount += 1;
          noteIfVisible(element, record.visibleAtInsertion);
        }
      }
    }
  }).observe(document, { childList: true, subtree: true });
  requestAnimationFrame(() => {
    for (const element of document.querySelectorAll(framingSelector)) {
      noteIfVisible(element, record.visibleAtFirstFrame);
    }
    record.firstFrameSeen = true;
  });
})();
`;

/** What the first-paint recorder hands back. */
interface FirstPaintRecord {
  readonly visibleAtInsertion: readonly string[];
  readonly visibleAtFirstFrame: readonly string[];
  readonly insertedCount: number;
  readonly firstFrameSeen: boolean;
}

/** What a page shows, read the same way with and without the extension. */
interface ShownPage {
  readonly pricesPaid: readonly string[];
  readonly visibleFraming: readonly string[];
  readonly productPartText: string;
  readonly spokenWasPrices: readonly string[];
  readonly emptiedLinks: readonly string[];
}

/** The start of a screen reader's copy of a "was" price, as Amazon writes it. */
const SPOKEN_WAS_PRICE_PATTERN_SOURCE = "^(List|Typical|Was|New|New Condition)( price| Price)?:";

/** The product's own part of a product page, apart from its carousels. */
const PRODUCT_PART_SELECTOR = "#ppd";

/** Thrown when the extension's isolated world cannot be found on the page. */
class ExtensionWorldMissingError extends Error {
  override readonly name = "ExtensionWorldMissingError";
}

/** The shops' own classes that print a reduced price in red or green. */
const SALE_COLOURS_STYLE =
  "<style>.green { color: #2a8703 } @layer shop { .h-text-red { color: #c00 !important } } .wt-text-slime { color: #258635 }</style>";

/**
 * Serve every saved page at its Amazon address and every copy of another shop's markup at its
 * shop's address, and abort every other request.
 */
async function serveSavedPages(context: BrowserContext): Promise<void> {
  const savedPageByAddress = new Map(
    savedPages().map((savedPage) => [savedPage.address, savedPageHtml(savedPage)]),
  );
  const shopCopyByAddress = new Map(
    SHOP_PAGE_COPIES.map((copy, copyIndex) => [
      shopPageCopyAddress(copyIndex),
      `<!doctype html><html><head><title>${copy.title}</title>${SALE_COLOURS_STYLE}</head><body>${copy.bodyHtml}</body></html>`,
    ]),
  );
  await context.route("**/*", async (route) => {
    const requestedAddress = route.request().url();
    const pageHtml =
      savedPageByAddress.get(requestedAddress) ?? shopCopyByAddress.get(requestedAddress);
    if (requestedAddress.startsWith("chrome-extension://")) {
      await route.continue();
      return;
    }
    if (pageHtml === undefined) {
      await route.abort();
      return;
    }
    await route.fulfill({ status: 200, contentType: "text/html", body: pageHtml });
  });
}

/** Open Chromium on a fresh profile, with the built extension loaded or not. */
async function openChromium(withExtension: boolean): Promise<BrowserContext> {
  const profileFolder = mkdtempSync(join(tmpdir(), "no-sale-profile-"));
  const extensionArguments = withExtension
    ? [
        `--disable-extensions-except=${BUILT_EXTENSION_FOLDER}`,
        `--load-extension=${BUILT_EXTENSION_FOLDER}`,
      ]
    : [];
  const context = await chromium.launchPersistentContext(profileFolder, {
    channel: "chromium",
    locale: "en-US",
    args: extensionArguments,
  });
  await serveSavedPages(context);
  return context;
}

/** Read what the page shows: its prices paid, any visible framing, and its product part's text. */
async function shownPage(page: Page): Promise<ShownPage> {
  const shown = await page.evaluate(
    ({ framingSelector, pricePaidSelector, productPartSelector, spokenWasPricePatternSource }) => {
      const visibleTextOf = (element: Element): string =>
        (element.textContent ?? "").replace(/\s+/g, " ").trim();
      const pricesPaid = Array.from(document.querySelectorAll(pricePaidSelector))
        .filter((pricePaid) => pricePaid.checkVisibility())
        .map(visibleTextOf);
      const visibleFraming = Array.from(document.querySelectorAll(framingSelector))
        .filter((framingElement) => framingElement.checkVisibility())
        .map(visibleTextOf);
      const productPart = document.querySelector<HTMLElement>(productPartSelector);
      const productPartText = productPart?.innerText ?? "";
      const spokenWasPricePattern = new RegExp(spokenWasPricePatternSource);
      const spokenWasPrices = Array.from(
        document.querySelectorAll(".a-offscreen, .apex-basisprice-offscreen-label"),
      )
        .filter(
          (spokenCopy) =>
            spokenCopy.checkVisibility() && spokenWasPricePattern.test(visibleTextOf(spokenCopy)),
        )
        .map(visibleTextOf);
      const emptiedLinks = Array.from(document.querySelectorAll<HTMLAnchorElement>("a[href]"))
        .filter(
          (link) =>
            link.checkVisibility() &&
            link.querySelector("img") === null &&
            visibleTextOf(link) !== "" &&
            link.innerText.trim() === "",
        )
        .map((link) => link.outerHTML.replace(/\s+/g, " ").slice(0, 100));
      return { pricesPaid, visibleFraming, productPartText, spokenWasPrices, emptiedLinks };
    },
    {
      framingSelector: FRAMING_SELECTOR,
      pricePaidSelector: PRICE_PAID_SELECTOR,
      productPartSelector: PRODUCT_PART_SELECTOR,
      spokenWasPricePatternSource: SPOKEN_WAS_PRICE_PATTERN_SOURCE,
    },
  );
  return shown;
}

/**
 * Evaluate an expression in the extension's own isolated world on the page, where `chrome.storage`
 * and `chrome.runtime` are the extension's, and return its value.
 */
async function evaluateInExtensionWorld(
  context: BrowserContext,
  page: Page,
  expression: string,
): Promise<unknown> {
  const session = await context.newCDPSession(page);
  const executionContexts: { id: number; name: string; auxData?: { type?: string } }[] = [];
  session.on("Runtime.executionContextCreated", (event) => {
    executionContexts.push(event.context);
  });
  await session.send("Runtime.enable");
  const extensionWorld = executionContexts.find(
    (executionContext) =>
      executionContext.auxData?.type === "isolated" && executionContext.name === EXTENSION_NAME,
  );
  if (extensionWorld === undefined) {
    throw new ExtensionWorldMissingError(
      `No isolated world named "${EXTENSION_NAME}" on the page: is dist/ built and loaded?`,
    );
  }
  const evaluation = await session.send("Runtime.evaluate", {
    expression,
    contextId: extensionWorld.id,
    awaitPromise: true,
    returnByValue: true,
  });
  await session.detach();
  const evaluatedValue: unknown = evaluation.result.value;
  return evaluatedValue;
}

/** Read the count of pages changed from the extension's own isolated world on the page. */
async function pagesChangedCount(context: BrowserContext, page: Page): Promise<number> {
  const countValue = await evaluateInExtensionWorld(
    context,
    page,
    "chrome.storage.local.get('pagesChangedCount').then((stored) => stored.pagesChangedCount ?? 0)",
  );
  return typeof countValue === "number" ? countValue : Number.NaN;
}

/** Wait until the count reaches a value or the wait runs out, and return the last count read. */
async function countAfterWaiting(
  context: BrowserContext,
  page: Page,
  expectedCount: number,
): Promise<number> {
  const deadline = Date.now() + COUNT_WAIT_MILLISECONDS;
  let lastCount = await pagesChangedCount(context, page);
  while (lastCount !== expectedCount && Date.now() < deadline) {
    await page.waitForTimeout(200);
    lastCount = await pagesChangedCount(context, page);
  }
  return lastCount;
}

/** Open a saved page in a fresh Chromium and read it, with or without the extension. */
async function visitSavedPage(
  savedPage: SavedPage,
  withExtension: boolean,
): Promise<{ shown: ShownPage; firstPaint: FirstPaintRecord; count: number }> {
  const context = await openChromium(withExtension);
  try {
    await context.addInitScript(FIRST_PAINT_RECORDER);
    const page = await context.newPage();
    await page.goto(savedPage.address, { waitUntil: "load" });
    await page.waitForFunction("window.noSaleFirstPaint && window.noSaleFirstPaint.firstFrameSeen");
    const firstPaint = (await page.evaluate("window.noSaleFirstPaint")) as FirstPaintRecord;
    const shown = await shownPage(page);
    const expectedCount = savedPage.hasSale ? 1 : 0;
    const count = withExtension
      ? await countAfterWaiting(context, page, savedPage.hasSale ? expectedCount : -1)
      : 0;
    return { shown, firstPaint, count };
  } finally {
    await context.close();
  }
}

for (const savedPage of savedPages()) {
  describe(`${savedPage.fileName}, end to end`, () => {
    it("shows no sale framing at any moment, keeps the price paid, and counts the page", async ({
      expect,
    }) => {
      const withoutExtension = await visitSavedPage(savedPage, false);
      const withExtension = await visitSavedPage(savedPage, true);

      expect(withExtension.firstPaint.visibleAtInsertion, "EV-04, at insertion").toEqual([]);
      expect(withExtension.firstPaint.visibleAtFirstFrame, "EV-04, at the first frame").toEqual([]);
      expect(withExtension.shown.visibleFraming, "EV-02, after load").toEqual([]);
      expect(withExtension.shown.spokenWasPrices, "no 'was' price for a screen reader").toEqual([]);
      expect(withExtension.shown.emptiedLinks, "no emptied link for Tab to stop on").toEqual([]);
      expect(withExtension.shown.pricesPaid, "EV-01, the price paid").toEqual(
        withoutExtension.shown.pricesPaid,
      );
      if (savedPage.hasSale) {
        expect(
          withoutExtension.shown.visibleFraming.length,
          "the page shows a sale",
        ).toBeGreaterThan(0);
        expect(withExtension.firstPaint.insertedCount, "framing was inserted").toBeGreaterThan(0);
        expect(withExtension.shown.pricesPaid.length, "a price paid is shown").toBeGreaterThan(0);
        expect(withExtension.count, "EV-05, counted once").toBe(1);
      } else {
        expect(
          withoutExtension.shown.productPartText.length,
          "the product part read",
        ).toBeGreaterThan(0);
        expect(withExtension.shown.productPartText, "EV-03, the product part as sent").toBe(
          withoutExtension.shown.productPartText,
        );
        expect(withExtension.count, "EV-05, not counted").toBe(0);
      }
    });
  });
}

describe("the toolbar switch, end to end (EV-08)", () => {
  it("shows the framing on open tabs at once when off, counts nothing while off, and on again", async ({
    expect,
  }) => {
    const saleSavedPage = savedPages().find((savedPage) => savedPage.hasSale);
    expect(saleSavedPage, "a saved sale page").toBeDefined();
    if (saleSavedPage === undefined) {
      return;
    }
    const context = await openChromium(true);
    try {
      const shopPage = await context.newPage();
      await shopPage.goto(saleSavedPage.address, { waitUntil: "load" });
      expect(await countAfterWaiting(context, shopPage, 1), "counted while on").toBe(1);
      const extensionId = await evaluateInExtensionWorld(context, shopPage, "chrome.runtime.id");
      expect(typeof extensionId).toBe("string");

      const popupPage = await context.newPage();
      await popupPage.goto(`chrome-extension://${String(extensionId)}/popup.html`);
      const switchControl = popupPage.getByRole("switch");
      await expect.poll(() => switchControl.getAttribute("aria-checked")).toBe("true");
      await expect.poll(() => popupPage.locator("#count").textContent()).toBe("1 page changed");
      const rulesBelowTheText = await popupPage.evaluate(() => {
        const sections = Array.from(document.querySelectorAll("section"));
        const lastIndexWithText = sections.findLastIndex(
          (section) => section.checkVisibility() && section.innerText.trim() !== "",
        );
        const lastSectionWithText = sections[lastIndexWithText];
        const borderWidths = [
          lastSectionWithText === undefined
            ? "no section with text"
            : getComputedStyle(lastSectionWithText).borderBottomWidth,
          ...sections
            .slice(lastIndexWithText + 1)
            .flatMap((section) => [
              getComputedStyle(section).borderTopWidth,
              getComputedStyle(section).borderBottomWidth,
            ]),
        ];
        return borderWidths.filter((borderWidth) => borderWidth !== "0px");
      });
      expect(rulesBelowTheText, "no rule drawn below the popup's last text").toEqual([]);
      await popupPage.keyboard.press("Tab");
      const focusRing = await popupPage.evaluate(() => {
        const focusedElement = document.activeElement;
        if (!(focusedElement instanceof HTMLElement)) {
          return null;
        }
        const focusedStyle = getComputedStyle(focusedElement);
        return {
          role: focusedElement.getAttribute("role"),
          outlineStyle: focusedStyle.outlineStyle,
          outlineColor: focusedStyle.outlineColor,
          textColor: getComputedStyle(document.body).color,
        };
      });
      const liveRegion = popupPage.getByRole("status");
      expect(await liveRegion.count(), "a live region, there before it speaks").toBe(1);
      expect(await liveRegion.textContent(), "silent until the switch is used").toBe("");
      expect(focusRing?.role, "the switch, first in the tab order").toBe("switch");
      expect(focusRing?.outlineStyle, "a focus ring").toBe("solid");
      expect(
        focusRing?.outlineColor,
        "the focus ring in the text's own colour, which keeps its contrast in light and dark",
      ).toBe(focusRing?.textColor);

      await switchControl.click();
      await expect.poll(() => switchControl.getAttribute("aria-checked")).toBe("false");
      await expect.poll(() => popupPage.locator("#off-for").textContent()).toMatch(/^Off for /);
      await expect
        .poll(() => popupPage.getByRole("status").textContent(), {
          message: "what changed, said by the live region",
        })
        .toBe("Discounts are showing now.");
      await expect
        .poll(async () => (await shownPage(shopPage)).visibleFraming.length, {
          message: "framing shown on the open tab, with no reload",
        })
        .toBeGreaterThan(0);

      await shopPage.reload({ waitUntil: "load" });
      await expect
        .poll(async () => (await shownPage(shopPage)).visibleFraming.length, {
          message: "framing shown while off",
        })
        .toBeGreaterThan(0);
      await shopPage.waitForTimeout(1000);
      expect(await pagesChangedCount(context, shopPage), "not counted while off").toBe(1);

      await switchControl.click();
      await expect.poll(() => switchControl.getAttribute("aria-checked")).toBe("true");
      await expect
        .poll(async () => (await shownPage(shopPage)).visibleFraming, {
          message: "hidden again on the open tab, with no reload",
        })
        .toEqual([]);
      await shopPage.reload({ waitUntil: "load" });
      expect((await shownPage(shopPage)).visibleFraming, "hidden again once on").toEqual([]);
      expect(await countAfterWaiting(context, shopPage, 2), "counted again once on").toBe(2);
    } finally {
      await context.close();
    }
  });
});

describe("the keyboard shortcut, end to end", () => {
  it("is the one the welcome page names, and Chrome gives it", async ({ expect }) => {
    const context = await openChromium(true);
    try {
      const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent("serviceworker"));
      const shortcutNow = (): Promise<string | undefined> =>
        worker.evaluate(async () => (await chrome.commands.getAll())[0]?.shortcut);
      const welcome = await context.newPage();
      await welcome.goto(new URL("welcome.html", worker.url()).href);
      const keysNamed = (await welcome.locator("kbd").allTextContents()).join("+");
      // Chrome drops a suggested key it keeps for itself without a word: Alt+Shift+N was one.
      await expect.poll(shortcutNow).toBe(keysNamed);
    } finally {
      await context.close();
    }
  });
});

describe("a switch the popup cannot read, end to end (EV-08)", () => {
  it("looks disabled as well as being disabled", async ({ expect }) => {
    const saleSavedPage = savedPages().find((savedPage) => savedPage.hasSale);
    expect(saleSavedPage, "a saved sale page").toBeDefined();
    if (saleSavedPage === undefined) {
      return;
    }
    const context = await openChromium(true);
    try {
      const shopPage = await context.newPage();
      await shopPage.goto(saleSavedPage.address, { waitUntil: "load" });
      const extensionId = await evaluateInExtensionWorld(context, shopPage, "chrome.runtime.id");
      await evaluateInExtensionWorld(
        context,
        shopPage,
        "chrome.storage.local.set({ noSaleSwitch: 'not a switch' })",
      );
      const popupPage = await context.newPage();
      await popupPage.goto(`chrome-extension://${String(extensionId)}/popup.html`);
      const switchControl = popupPage.getByRole("switch");
      await expect.poll(() => switchControl.isDisabled()).toBe(true);
      const disabledLook = await switchControl.evaluate((element) => ({
        opacity: Number(getComputedStyle(element).opacity),
        cursor: getComputedStyle(element).cursor,
      }));
      expect(disabledLook.opacity, "greyed").toBeLessThan(1);
      expect(disabledLook.cursor, "no pointer").not.toBe("pointer");
    } finally {
      await context.close();
    }
  });
});

describe("a redraw after load, end to end (EV-09)", () => {
  it("shows no framing when the price block and the deal badge are drawn again", async ({
    expect,
  }) => {
    const pageWithChoices = savedPages().find(
      (savedPage) => savedPage.fileName === "two-price-blocks.html",
    );
    expect(pageWithChoices, "the saved page with size choices").toBeDefined();
    if (pageWithChoices === undefined) {
      return;
    }
    const context = await openChromium(true);
    try {
      await context.addInitScript(FIRST_PAINT_RECORDER);
      const page = await context.newPage();
      await page.goto(pageWithChoices.address, { waitUntil: "load" });
      await page.waitForFunction(
        "window.noSaleFirstPaint && window.noSaleFirstPaint.firstFrameSeen",
      );
      const insertedBeforeRedraw = await page.evaluate("window.noSaleFirstPaint.insertedCount");
      const redrawnBlockCount = await page.evaluate(() => {
        const redrawnBlocks = Array.from(
          document.querySelectorAll(
            "#corePriceDisplay_desktop_feature_div, #dealBadge_feature_div, #twister-plus-inline-twister",
          ),
        );
        for (const block of redrawnBlocks) {
          block.replaceWith(block.cloneNode(true));
        }
        return redrawnBlocks.length;
      });
      await page.waitForTimeout(300);
      const afterRedraw = (await page.evaluate("window.noSaleFirstPaint")) as FirstPaintRecord;
      expect(redrawnBlockCount, "blocks redrawn").toBeGreaterThan(0);
      expect(afterRedraw.insertedCount, "framing drawn again").toBeGreaterThan(
        Number(insertedBeforeRedraw),
      );
      expect(afterRedraw.visibleAtInsertion, "nothing shown when drawn again").toEqual([]);
      expect((await shownPage(page)).visibleFraming, "nothing shown after").toEqual([]);
    } finally {
      await context.close();
    }
  });
});

describe("a search card added after load, end to end (EV-10)", () => {
  it("shows no framing on a card the page adds as it scrolls", async ({ expect }) => {
    const searchPage = savedPages().find((savedPage) => savedPage.kind === "search");
    expect(searchPage, "a saved search page").toBeDefined();
    if (searchPage === undefined) {
      return;
    }
    const context = await openChromium(true);
    try {
      await context.addInitScript(FIRST_PAINT_RECORDER);
      const page = await context.newPage();
      await page.goto(searchPage.address, { waitUntil: "load" });
      await page.waitForFunction(
        "window.noSaleFirstPaint && window.noSaleFirstPaint.firstFrameSeen",
      );
      const insertedBeforeScroll = Number(
        await page.evaluate("window.noSaleFirstPaint.insertedCount"),
      );
      const addedCardCount = await page.evaluate(() => {
        const resultsList = document.querySelector(".s-main-slot");
        const saleCards = Array.from(
          document.querySelectorAll("[data-component-type='s-search-result']"),
        ).filter((card) => card.querySelector(".a-text-price[data-a-strike='true']") !== null);
        for (const saleCard of saleCards.slice(0, 3)) {
          resultsList?.append(saleCard.cloneNode(true));
        }
        return Math.min(saleCards.length, 3);
      });
      await page.waitForTimeout(300);
      const afterScroll = (await page.evaluate("window.noSaleFirstPaint")) as FirstPaintRecord;
      expect(addedCardCount, "cards added").toBeGreaterThan(0);
      expect(afterScroll.insertedCount, "framing added").toBeGreaterThan(insertedBeforeScroll);
      expect(afterScroll.visibleAtInsertion, "nothing shown when added").toEqual([]);
      expect((await shownPage(page)).visibleFraming, "nothing shown after").toEqual([]);

      const readCount = async (countKey: string): Promise<unknown> =>
        evaluateInExtensionWorld(
          context,
          page,
          `chrome.storage.local.get('${countKey}').then((stored) => stored['${countKey}'] ?? 0)`,
        );
      await expect
        .poll(() => readCount("searchesCount"), { message: "the search counted" })
        .toBe(1);
      const productPage = savedPages().find((savedPage) => savedPage.kind === "product");
      if (productPage !== undefined) {
        await page.goto(productPage.address, { waitUntil: "load", referer: searchPage.address });
        await expect
          .poll(() => readCount("productPagesFromSearchCount"), {
            message: "the product page opened from the search counted",
          })
          .toBe(1);
      }
    } finally {
      await context.close();
    }
  });
});

describe("the shops beside Amazon, end to end", () => {
  it("hides each shop's framing and keeps its price paid, in Chromium", async ({ expect }) => {
    const context = await openChromium(true);
    try {
      const page = await context.newPage();
      for (const [copyIndex, copy] of SHOP_PAGE_COPIES.entries()) {
        await page.goto(shopPageCopyAddress(copyIndex), { waitUntil: "load" });
        const label = `${copy.shop}: ${copy.title}`;
        const isShown = (elementId: string): Promise<boolean> =>
          page.evaluate((id) => document.getElementById(id)?.checkVisibility() === true, elementId);
        for (const hiddenId of copy.hiddenIds) {
          await expect
            .poll(() => isShown(hiddenId), { message: `${label}, ${hiddenId}` })
            .toBe(false);
        }
        for (const keptId of copy.keptIds) {
          expect(await isShown(keptId), `${label}, ${keptId}`).toBe(true);
        }
        for (const inkId of copy.inkIds ?? []) {
          const [redShare, greenShare] = await page.evaluate((id) => {
            const price = document.getElementById(id);
            return price === null
              ? []
              : (getComputedStyle(price).webkitTextFillColor.match(/\d+/g) ?? []);
          }, inkId);
          expect(redShare, `${label}, ${inkId} is neither red nor green`).toBeDefined();
          expect(
            Math.abs(Number(redShare) - Number(greenShare)),
            `${label}, ${inkId} is neither red nor green`,
          ).toBeLessThan(5);
        }
      }
    } finally {
      await context.close();
    }
  });

  it("hides a badge on a card the shop adds after load", async ({ expect }) => {
    const copyIndex = SHOP_PAGE_COPIES.findIndex(
      (copy) => copy.shop === "walmart" && copy.hiddenIds.includes("deal-badge"),
    );
    expect(copyIndex, "a Walmart copy with a Deal badge").toBeGreaterThanOrEqual(0);
    const context = await openChromium(true);
    try {
      const page = await context.newPage();
      await page.goto(shopPageCopyAddress(copyIndex), { waitUntil: "load" });
      await page.evaluate(() => {
        const addedBadge = document.createElement("span");
        addedBadge.id = "added-deal-badge";
        addedBadge.setAttribute("data-testid", "badgeTagComponent");
        addedBadge.innerHTML = "<span>Clearance</span>";
        document.body.append(addedBadge);
      });
      await expect
        .poll(
          () =>
            page.evaluate(
              () => document.getElementById("added-deal-badge")?.checkVisibility() === true,
            ),
          { message: "the badge added after load" },
        )
        .toBe(false);
    } finally {
      await context.close();
    }
  });
});

describe("the choice about pressure lines, end to end", () => {
  it("hides low stock by default, and shows it at once when the popup keeps it", async ({
    expect,
  }) => {
    const context = await openChromium(true);
    try {
      const pressurePageAddress = "https://www.walmart.com/ip/pressure-lines/100001";
      await context.route(pressurePageAddress, (route) =>
        route.fulfill({
          status: 200,
          contentType: "text/html",
          body: `<!doctype html><html><head><title>Pressure</title></head><body>
            <span id="low">Only 1 left in stock</span>
            <span id="bought">1K+ bought in past month</span></body></html>`,
        }),
      );
      const shopPage = await context.newPage();
      await shopPage.goto(pressurePageAddress, { waitUntil: "load" });
      const isShown = (elementId: string): Promise<boolean> =>
        shopPage.evaluate(
          (id) => document.getElementById(id)?.checkVisibility() === true,
          elementId,
        );
      await expect.poll(() => isShown("low")).toBe(false);
      await expect.poll(() => isShown("bought")).toBe(false);
      const extensionId = await evaluateInExtensionWorld(context, shopPage, "chrome.runtime.id");
      const popupPage = await context.newPage();
      await popupPage.goto(`chrome-extension://${String(extensionId)}/popup.html`);
      await popupPage.getByLabel("Hide “Only 3 left” too").uncheck();
      await shopPage.bringToFront();
      await expect.poll(() => isShown("low")).toBe(true);
      expect(await isShown("bought")).toBe(false);
    } finally {
      await context.close();
    }
  });
});

describe("a cheaper new offer from another seller, end to end", () => {
  it("says so under the price, follows the offers as they change, and goes when switched off", async ({
    expect,
  }) => {
    const productPage = savedPages().find(
      (savedPage) => savedPage.fileName === "implausible-typical-price.html",
    );
    expect(productPage, "the saved page with a New-only offers box").toBeDefined();
    if (productPage === undefined) {
      return;
    }
    const context = await openChromium(true);
    try {
      const page = await context.newPage();
      await page.goto(productPage.address, { waitUntil: "load" });
      const lineText = (): Promise<string | null> =>
        page.evaluate(() => {
          const line = document.getElementById("no-sale-other-offer");
          return line?.checkVisibility() === true ? (line.textContent ?? "") : null;
        });
      expect(await lineText(), "no line while every other offer is dearer").toBeNull();

      await page.evaluate(() => {
        const spokenPrice = document.querySelector("#aod-ingress-link .a-price .a-offscreen");
        if (spokenPrice !== null) {
          spokenPrice.textContent = "$9.99";
        }
      });
      await expect
        .poll(lineText, { message: "the line once Amazon redraws a cheaper offer" })
        .toMatch(
          /^No Sale: Another seller has this new for \$[\d.]+ less, with free shipping\. See offers$/,
        );
      const linePlace = await page.evaluate(
        () => document.getElementById("no-sale-other-offer")?.previousElementSibling?.id,
      );
      expect(linePlace).toBe("corePriceDisplay_desktop_feature_div");

      await evaluateInExtensionWorld(
        context,
        page,
        "chrome.storage.local.set({ noSaleSwitch: { isOn: false, offSinceMilliseconds: 1, timesTurnedOff: 1, longestOffMilliseconds: 0 } })",
      );
      await expect.poll(lineText, { message: "the line once switched off" }).toBeNull();
    } finally {
      await context.close();
    }
  });
});

describe("one shop turned off, end to end", () => {
  it("offers the shop in front its own switch, and leaves the other shops changed", async ({
    expect,
  }) => {
    const context = await openChromium(true);
    try {
      const pageOf = async (shop: string): Promise<Page> => {
        const copyIndex = SHOP_PAGE_COPIES.findIndex((copy) => copy.shop === shop);
        const page = await context.newPage();
        await page.goto(shopPageCopyAddress(copyIndex), { waitUntil: "load" });
        return page;
      };
      const targetPage = await pageOf("target");
      const bestBuyPage = await pageOf("bestbuy");
      const isShown = (page: Page, elementId: string): Promise<boolean> =>
        page.evaluate((id) => document.getElementById(id)?.checkVisibility() === true, elementId);
      await expect.poll(() => isShown(targetPage, "was")).toBe(false);
      const extensionId = await evaluateInExtensionWorld(context, targetPage, "chrome.runtime.id");

      const popupPage = await context.newPage();
      const popupAddress = `chrome-extension://${String(extensionId)}/popup.html`;
      await popupPage.goto(popupAddress);
      await expect.poll(() => popupPage.locator("#where-it-works").isVisible()).toBe(true);
      expect(await popupPage.getByRole("switch").count(), "no shop switch off a shop").toBe(1);

      // The popup opens over the page in front; here it is a tab, loaded again behind the shop's.
      await targetPage.bringToFront();
      await popupPage.reload();
      const targetSwitch = popupPage.getByRole("switch", { name: "On Target" });
      await expect.poll(() => targetSwitch.getAttribute("aria-checked")).toBe("true");
      await targetSwitch.click();
      await expect
        .poll(() => popupPage.getByRole("status").textContent())
        .toBe("Discounts are showing now on Target.");
      await expect.poll(() => isShown(targetPage, "was"), { message: "Target as sent" }).toBe(true);
      expect(await isShown(bestBuyPage, "savings"), "Best Buy still changed").toBe(false);

      await targetSwitch.click();
      await expect.poll(() => isShown(targetPage, "was"), { message: "hidden again" }).toBe(false);
    } finally {
      await context.close();
    }
  });
});

describe("a shop that writes its page late, end to end", () => {
  it("hides a price written after load, counts the page, and shortens its spoken price", async ({
    expect,
  }) => {
    const context = await openChromium(true);
    try {
      const latePageAddress = "https://www.walmart.com/ip/late-price/100002";
      await context.route(latePageAddress, (route) =>
        route.fulfill({
          status: 200,
          contentType: "text/html",
          body: "<!doctype html><html><head><title>Late</title></head><body><main></main></body></html>",
        }),
      );
      const page = await context.newPage();
      await page.goto(latePageAddress, { waitUntil: "load" });
      await page.waitForTimeout(600);
      await page.evaluate(() => {
        const main = document.querySelector("main");
        if (main !== null) {
          main.innerHTML = `<span id="spoken" data-testid="unified-global-product-price-a11y-text">Price Now $79.98 Was $129.00</span>
            <span id="badge" data-testid="badgeTagComponent"><span>Deal</span></span>`;
        }
      });
      await expect
        .poll(() => page.evaluate(() => document.getElementById("badge")?.checkVisibility()))
        .toBe(false);
      await expect
        .poll(() => page.evaluate(() => document.getElementById("spoken")?.textContent), {
          timeout: 4000,
        })
        .toBe("Price $79.98");
      expect(await countAfterWaiting(context, page, 1), "counted though it came late").toBe(1);
    } finally {
      await context.close();
    }
  });
});

describe("the price a screen reader says on Amazon, end to end", () => {
  it("names no sale while the page is still loading", async ({ expect }) => {
    const context = await openChromium(true);
    try {
      const slowPageAddress = "https://www.amazon.com/dp/B0SLOWPAGE";
      await context.route(slowPageAddress, (route) =>
        route.fulfill({
          contentType: "text/html",
          body: `<!doctype html><html><head><title>Slow</title></head><body>
            <span id="apex-pricetopay-accessibility-label"> $89.97 with 25 percent savings </span>
            <img alt="" src="https://www.amazon.com/never-answers.png"></body></html>`,
        }),
      );
      // The picture is never answered, so the page never finishes loading.
      await context.route("https://www.amazon.com/never-answers.png", () => undefined);
      const page = await context.newPage();
      await page.goto(slowPageAddress, { waitUntil: "domcontentloaded" });
      const spokenPrice = page.locator("#apex-pricetopay-accessibility-label");
      await expect.poll(async () => (await spokenPrice.textContent())?.trim()).toBe("$89.97");
      expect(await page.evaluate(() => document.readyState)).toBe("interactive");
    } finally {
      await context.close();
    }
  });
});
