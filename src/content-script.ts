/**
 * The content script, which runs on every page of a shop No Sale works on (`src/shops.ts`) from its
 * very start (`document_start`):
 *
 * 1. It reads the switch. Only when the shopper has switched No Sale off does it put the
 *    switched-off mark on the page, which turns every rule of the stylesheet off, so Amazon's page
 *    shows as sent. A switch it cannot read leaves the page changed, as before.
 * 2. Once the page is parsed, and only while on, it asks whether any rule matched and, if one did,
 *    adds one to the count of pages changed; and it counts a search, or a product page opened from
 *    a search, for phase 4's signal (DR-03), from the address and the page it came from alone.
 *
 * 3. While the page is open, it follows the switch: turned off or on from the popup, the mark is put
 *    on or taken off at once, so an open tab shows the change without a reload. A page turned on
 *    this way is not counted; it was not loaded with No Sale on.
 *    It also puts the shopper's choice about pressure lines on the page (`pressure-settings.ts`)
 *    and follows it the same way.
 * 4. On every shop, it reads the words of short lines of text and marks the pressure among them
 *    ("Only 3 left in stock", "1K+ bought in past month", "In 20+ carts"; `urgency-rules.ts`),
 *    once the page is parsed and then as cards arrive; the stylesheet hides what is marked.
 *    On a shop whose badges its markup does not tell apart (every shop but Amazon), it reads the
 *    words of the elements the shop's text rules name and marks the sale framing among them, once
 *    the page is parsed and then as cards arrive (`other-shops-rules.ts`). It marks whether the
 *    switch is on or off: the stylesheet hides what is marked only while it is on.
 * 5. On an Amazon product page, while on, it reads the price paid and Amazon's own "Other sellers
 *    on Amazon" box, and when another seller has the item new for less it puts one line under
 *    the price saying so, with a link to Amazon's offers (`other-offers.ts`). It reads them again
 *    as the page changes, and takes the line away when switched off. This line is the only thing
 *    No Sale adds to a shop's page.
 *
 * It hides nothing itself: the shop's stylesheet in the manifest has hidden the framing it can
 * name before the page was drawn (the architecture's DV-01), and hides what is marked. It reads
 * nothing of the page but that one yes or no, the words of the badges its rules name, the two
 * prices the other-offer line compares, the page's
 * path and whether it was opened from Amazon's search, and keeps nothing but three numbers (the
 * audit's SEC-01 and SEC-04).
 */

import { drawOtherOfferLine } from "./other-offers.ts";
import {
  MARKED_FRAMING_ATTRIBUTE,
  OTHER_SHOPS_RULES,
  textFramingElements,
} from "./other-shops-rules.ts";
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
import { isOnForShop, SWITCH_STATE_KEY, type SwitchState, switchStateFrom } from "./settings.ts";
import { pricePaidSelectorForShop, stylesheetRulesForShop } from "./shop-rules.ts";
import { type Shop, shopOfHost } from "./shops.ts";
import { URGENCY_ATTRIBUTE, urgencyElements } from "./urgency-rules.ts";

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

/** On Amazon, draw, change or take away the line about a cheaper new offer (`other-offers.ts`). */
function drawOtherOffer(): void {
  if (PAGE_SHOP === "amazon" && document.readyState !== "loading") {
    drawOtherOfferLine(document, isOnForThisPage);
  }
}

/**
 * Mark the pressure lines in a page or a part just added, and on every shop but Amazon the sale
 * framing its text rules find, and say whether any was found.
 */
function markTextFraming(root: ParentNode): boolean {
  const pressureLines = urgencyElements(root, pricePaidSelectorForShop(PAGE_SHOP));
  for (const pressureLine of pressureLines) {
    pressureLine.element.setAttribute(URGENCY_ATTRIBUTE, pressureLine.kind);
  }
  if (PAGE_SHOP === "amazon") {
    return pressureLines.length > 0;
  }
  const framingElements = textFramingElements(root, OTHER_SHOPS_RULES[PAGE_SHOP]);
  for (const framingElement of framingElements) {
    framingElement.setAttribute(MARKED_FRAMING_ATTRIBUTE, "");
  }
  return framingElements.length > 0 || pressureLines.length > 0;
}

/** Mark cards as the shop adds them, a frame at a time, for as long as the page is open. */
function markTextFramingAsCardsArrive(): void {
  const addedElements = new Set<Element>();
  let isFrameRequested = false;
  const markAdded = (): void => {
    isFrameRequested = false;
    const elementsToMark = Array.from(addedElements).filter((element) => element.isConnected);
    addedElements.clear();
    for (const element of elementsToMark) {
      // The rules read an element's own words: a badge whose words were just written is read
      // through its parent, so a candidate the change sits inside is read again too.
      markTextFraming(element.parentElement ?? element);
    }
    // A size or colour picked redraws the price and the other offers: read them again.
    drawOtherOffer();
  };
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      const changedElement =
        mutation.target instanceof Element ? mutation.target : mutation.target.parentElement;
      if (changedElement !== null) {
        addedElements.add(changedElement);
      }
    }
    if (!isFrameRequested && addedElements.size > 0) {
      isFrameRequested = true;
      requestAnimationFrame(markAdded);
    }
  });
  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    characterData: true,
  });
}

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

/** Add one to a count kept in `chrome.storage.local`. */
async function addOneTo(countKey: string): Promise<void> {
  const stored = await chrome.storage.local.get(countKey);
  const previousCount = pagesChangedCountFrom(stored[countKey]);
  await chrome.storage.local.set({ [countKey]: previousCount + 1 });
}

/**
 * Count the page: changed when the stylesheet hid framing or text framing was marked; on Amazon, a
 * search or a page opened from one (DR-03 is Amazon's signal).
 */
async function countThisPage(hasMarkedFraming: boolean): Promise<void> {
  if (hasMarkedFraming || pageHasSaleFraming(document, stylesheetRulesForShop(PAGE_SHOP))) {
    await addOneTo(PAGES_CHANGED_COUNT_KEY);
  }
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

/**
 * Put the switched-off mark on the page, or take it off, as the switch says, and draw or take
 * away the other-offer line with it.
 */
function markThePage(switchState: SwitchState | null): void {
  isOnForThisPage = isOnForShop(switchState, PAGE_SHOP);
  drawOtherOffer();
  if (isOnForThisPage) {
    document.documentElement.removeAttribute(SWITCHED_OFF_ATTRIBUTE);
  } else {
    document.documentElement.setAttribute(SWITCHED_OFF_ATTRIBUTE, "");
  }
}

/** Follow the switch while the page is open, so a turn applies to open tabs at once. */
function followTheSwitch(): void {
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== "local") {
      return;
    }
    const pressureChange = changes[PRESSURE_SETTINGS_KEY];
    if (pressureChange !== undefined) {
      markPressureChoice(document.documentElement, pressureSettingsFrom(pressureChange.newValue));
    }
    const switchChange = changes[SWITCH_STATE_KEY];
    if (switchChange === undefined) {
      return;
    }
    markThePage(switchStateFrom(switchChange.newValue));
  });
}

/**
 * Read the switch and mark the page as switched off when it is; once the page is parsed, mark its
 * text framing and keep marking as cards arrive, and count the page when the switch is on.
 */
async function applyTheSwitch(): Promise<void> {
  const stored = await chrome.storage.local.get([SWITCH_STATE_KEY, PRESSURE_SETTINGS_KEY]);
  const switchState = switchStateFrom(stored[SWITCH_STATE_KEY]);
  markThePage(switchState);
  markPressureChoice(document.documentElement, pressureSettingsFrom(stored[PRESSURE_SETTINGS_KEY]));
  await whenPageIsParsed();
  const hasMarkedFraming = markTextFraming(document);
  drawOtherOffer();
  markTextFramingAsCardsArrive();
  if (!isOnForShop(switchState, PAGE_SHOP)) {
    return;
  }
  await countThisPage(hasMarkedFraming);
}

followTheSwitch();
applyTheSwitch().catch((error: unknown) => {
  // The page stays changed and only the count misses it, as the architecture accepts.
  console.error("No Sale could not read its switch or count this page:", error);
});
