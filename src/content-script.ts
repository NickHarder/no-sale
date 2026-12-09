/**
 * The content script, which runs on every Amazon page from its very start (`document_start`):
 *
 * 1. It reads the switch. Only when the shopper has switched No Sale off does it put the
 *    switched-off mark on the page, which turns every rule of the stylesheet off, so Amazon's page
 *    shows as sent. A switch it cannot read leaves the page changed, as before.
 * 2. Once the page is parsed, and only while on, it asks whether any rule matched and, if one did,
 *    adds one to the count of pages changed; and it counts a search, or a product page opened from
 *    a search, for phase 4's signal (DR-03), from the address and the page it came from alone.
 *
 * It hides nothing itself: the manifest's stylesheet has hidden the framing before the page was
 * drawn (the architecture's DV-01). It reads nothing of the page but that one yes or no, the page's
 * path and whether it was opened from Amazon's search, and keeps nothing but three numbers (the
 * audit's SEC-01 and SEC-04).
 */
import { PAGES_CHANGED_COUNT_KEY, pagesChangedCountFrom } from "./pages-changed-count.ts";
import { pageHasSaleFraming, SWITCHED_OFF_ATTRIBUTE } from "./sale-framing-rules.ts";
import {
  PRODUCT_PAGES_FROM_SEARCH_COUNT_KEY,
  SEARCHES_COUNT_KEY,
  visitKindOf,
} from "./search-counts.ts";
import { isOnForShop, SWITCH_STATE_KEY, switchStateFrom } from "./settings.ts";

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

/** Count the page: changed when the stylesheet hid framing; a search or a page opened from one. */
async function countThisPage(): Promise<void> {
  await whenPageIsParsed();
  if (pageHasSaleFraming(document)) {
    await addOneTo(PAGES_CHANGED_COUNT_KEY);
  }
  const visitKind = visitKindOf(location.pathname, document.referrer);
  if (visitKind === "search") {
    await addOneTo(SEARCHES_COUNT_KEY);
  }
  if (visitKind === "product-from-search") {
    await addOneTo(PRODUCT_PAGES_FROM_SEARCH_COUNT_KEY);
  }
}

/** Read the switch; mark the page as switched off when it is, or count it when it is on. */
async function applyTheSwitch(): Promise<void> {
  const stored = await chrome.storage.local.get(SWITCH_STATE_KEY);
  const switchState = switchStateFrom(stored[SWITCH_STATE_KEY]);
  if (!isOnForShop(switchState, "amazon")) {
    document.documentElement.setAttribute(SWITCHED_OFF_ATTRIBUTE, "");
    return;
  }
  await countThisPage();
}

applyTheSwitch().catch((error: unknown) => {
  // The page stays changed and only the count misses it, as the architecture accepts.
  console.error("No Sale could not read its switch or count this page:", error);
});
