/**
 * The content script, which runs on every page of a shop No Sale works on (`src/shops.ts`) from its
 * very start (`document_start`):
 *
 * 1. It reads the switch and the shops turned off one by one. Only when No Sale is off for this
 *    shop does it put the switched-off mark on the page, which turns every rule of the stylesheet
 *    off, so the page shows as sent. A switch it cannot read leaves the page changed, as before.
 * 2. While on, it marks what only words tell apart, pressure lines and some shops' sale badges, for
 *    the stylesheet to hide, as the page is built and as it changes (`page-marker.ts`), and once
 *    the page has loaded (on Amazon at once) takes the sale out of the price a screen reader says (`spoken-prices.ts`).
 * 3. On an Amazon product page, while on, it reads the price paid and Amazon's own "Other sellers
 *    on Amazon" box, and when another seller has the item new for less it puts one line under
 *    the price saying so, with a link to Amazon's offers (`other-offers.ts`). This line is the
 *    only thing No Sale adds to a shop's page.
 * 4. A page loaded while on is counted once if a rule hid anything on it; and on Amazon a search,
 *    or a product page opened from a search, for phase 4's signal (DR-03), from the address and
 *    the page it came from alone.
 * 5. While the page is open, it follows the switch, the shops turned off and the shopper's choice
 *    about pressure lines (`pressure-settings.ts`), so an open tab changes at once, with no reload.
 *    Switched off, it reads nothing more of the page.
 * 6. It tells No Sale's own popup which shop the page is, when asked.
 *
 * It hides nothing itself: the shop's stylesheet in the manifest has hidden the framing it can
 * name before the page was drawn (the architecture's DV-01), and hides what is marked. What it
 * reads of the page stays in the page: it keeps nothing but three numbers (the audit's SEC-01 and
 * SEC-04).
 */

import { drawOtherOfferLine } from "./other-offers.ts";
import { pageMarker } from "./page-marker.ts";
import { PAGES_CHANGED_COUNT_KEY, pagesChangedCountFrom } from "./pages-changed-count.ts";
import {
  markPressureChoice,
  PRESSURE_SETTINGS_KEY,
  pressureSettingsFrom,
} from "./pressure-settings.ts";
import { pageHasSaleFraming, SWITCHED_OFF_ATTRIBUTE } from "./sale-framing-rules.ts";
import {
  PRODUCT_PAGES_FROM_SEARCH_COUNT_KEY,
  SEARCHES_COUNT_KEY,
  visitKindOf,
} from "./search-counts.ts";
import { isOnForShop, SWITCH_STATE_KEY, switchStateFrom } from "./settings.ts";
import { stylesheetRulesForShop } from "./shop-rules.ts";
import { type Shop, shopOfHost } from "./shops.ts";
import { SHOPS_OFF_KEY, shopsOffFrom, WHICH_SHOP_QUESTION } from "./shops-off.ts";
import { spokenPrices } from "./spoken-prices.ts";

/** Thrown when the content script runs on a host the manifest should not have given it. */
class UnknownShopError extends Error {
  override readonly name = "UnknownShopError";
}

/** The shop of this page; the manifest runs the script on no other host. */
function currentShop(): Shop {
  const shop = shopOfHost(location.hostname);
  if (shop === null) {
    throw new UnknownShopError(
      `No Sale has no rules for ${location.hostname}: add it to src/shops.ts or take it out of the manifest.`,
    );
  }
  return shop;
}

/** This page's shop. */
const PAGE_SHOP = currentShop();

/** Whether No Sale is on for this page's shop, as last read; on until the switch says otherwise. */
let isOnForThisPage = true;

/**
 * Whether the page's own code would leave a changed text alone: at once on Amazon, whose prices come
 * written in the page; elsewhere once it has loaded and its code has had a moment to take it over.
 */
let isPageSettled = PAGE_SHOP === "amazon";

/** What a screen reader says of this page's prices. */
const PAGE_SPOKEN_PRICES = spokenPrices(PAGE_SHOP);

/** On Amazon, draw, change or take away the line about a cheaper new offer (`other-offers.ts`). */
function drawOtherOffer(): void {
  if (PAGE_SHOP === "amazon" && document.readyState !== "loading") {
    drawOtherOfferLine(document, isOnForThisPage);
  }
}

/** Marks this page's lines; after each reading, the spoken prices and the offers follow. */
const PAGE_MARKER = pageMarker(PAGE_SHOP, (parts) => {
  if (isPageSettled) {
    for (const part of parts) {
      PAGE_SPOKEN_PRICES.shorten(part);
    }
  }
  // A size or colour picked redraws the price and the other offers: read them again.
  drawOtherOffer();
});

/** Resolve once the page's HTML has been parsed. */
function whenPageIsParsed(): Promise<void> {
  if (document.readyState !== "loading") {
    return Promise.resolve();
  }
  const parsed = new Promise<void>((resolve) => {
    document.addEventListener("DOMContentLoaded", () => resolve(), { once: true });
  });
  return parsed;
}

/** How long after it loads a page is left to its own code, in milliseconds. */
const SETTLING_MILLISECONDS = 1000;

/** Resolve once the page has loaded and its own code has had a moment to take it over. */
async function whenPageIsSettled(): Promise<void> {
  if (document.readyState !== "complete") {
    await new Promise<void>((resolve) => {
      window.addEventListener("load", () => resolve(), { once: true });
    });
  }
  await wait(SETTLING_MILLISECONDS);
}

/** Resolve after this long. */
function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

/** Add one to a count kept in `chrome.storage.local`. */
async function addOneTo(countKey: string): Promise<void> {
  const stored = await chrome.storage.local.get(countKey);
  const previousCount = pagesChangedCountFrom(stored[countKey]);
  await chrome.storage.local.set({ [countKey]: previousCount + 1 });
}

/**
 * When to look for something hidden on the page, in milliseconds after it is parsed and after each
 * look: some shops (Target, Walmart) write their prices seconds after the page itself.
 */
const LOOK_AGAIN_AFTER_MILLISECONDS: readonly number[] = [0, 1500, 4000, 8000];

/** Count the page as changed, once, if a rule hides anything on it while No Sale is on. */
async function countIfChanged(): Promise<void> {
  for (const waitMilliseconds of LOOK_AGAIN_AFTER_MILLISECONDS) {
    await wait(waitMilliseconds);
    if (!isOnForThisPage) {
      return;
    }
    if (pageHasSaleFraming(document, stylesheetRulesForShop(PAGE_SHOP))) {
      await addOneTo(PAGES_CHANGED_COUNT_KEY);
      return;
    }
  }
}

/** On Amazon, count a search or a product page opened from one (DR-03 is Amazon's signal). */
async function countVisit(): Promise<void> {
  if (PAGE_SHOP !== "amazon") {
    return;
  }
  const visitKind = visitKindOf(location.pathname, document.referrer);
  if (visitKind === "search") {
    await addOneTo(SEARCHES_COUNT_KEY);
  }
  if (visitKind === "product-from-search") {
    await addOneTo(PRODUCT_PAGES_FROM_SEARCH_COUNT_KEY);
  }
}

/** Turn No Sale on or off for this page as its storage says, and do or undo what it does. */
function applySettings(stored: Readonly<Record<string, unknown>>): void {
  isOnForThisPage = isOnForShop(
    switchStateFrom(stored[SWITCH_STATE_KEY]),
    shopsOffFrom(stored[SHOPS_OFF_KEY]),
    PAGE_SHOP,
  );
  document.documentElement.toggleAttribute(SWITCHED_OFF_ATTRIBUTE, !isOnForThisPage);
  markPressureChoice(document.documentElement, pressureSettingsFrom(stored[PRESSURE_SETTINGS_KEY]));
  if (isOnForThisPage) {
    PAGE_MARKER.start();
  } else {
    PAGE_MARKER.stop();
    PAGE_SPOKEN_PRICES.restore();
    drawOtherOffer();
  }
}

/** Everything the shopper can choose. */
const SETTINGS_KEYS = [SWITCH_STATE_KEY, SHOPS_OFF_KEY, PRESSURE_SETTINGS_KEY];

/** Read the settings and apply them to this page. */
async function readAndApplySettings(): Promise<void> {
  applySettings(await chrome.storage.local.get(SETTINGS_KEYS));
}

/** Say so when the settings or a count could not be read or stored; the page stays changed. */
function noteFailure(error: unknown): void {
  console.error("No Sale could not read its settings or count this page:", error);
}

/** Follow the settings while the page is open, so a change applies to open tabs at once. */
function followSettings(): void {
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === "local" && SETTINGS_KEYS.some((key) => key in changes)) {
      readAndApplySettings().catch(noteFailure);
    }
  });
}

/** Tell No Sale's popup which shop this page is; no page can ask, only the extension. */
function answerThePopup(): void {
  chrome.runtime.onMessage.addListener((question: unknown, _sender, answer) => {
    if (question === WHICH_SHOP_QUESTION) {
      answer(PAGE_SHOP);
    }
  });
}

/** Apply the settings from the page's start, and count the page once it is parsed. */
async function run(): Promise<void> {
  await readAndApplySettings();
  await whenPageIsParsed();
  drawOtherOffer();
  if (isOnForThisPage) {
    await Promise.all([countIfChanged(), countVisit()]);
  }
}

/** Once the page has settled, shorten its spoken prices, and those of parts added after. */
async function shortenSpokenPrices(): Promise<void> {
  await whenPageIsSettled();
  isPageSettled = true;
  if (isOnForThisPage) {
    PAGE_SPOKEN_PRICES.shorten(document.documentElement);
  }
}

followSettings();
answerThePopup();
run().catch(noteFailure);
shortenSpokenPrices().catch(noteFailure);
