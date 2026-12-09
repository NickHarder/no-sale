/**
 * The content script: on an Amazon page, once it is ready, ask whether any sale framing rule
 * matched, and if one did, add one to the count of pages changed in `chrome.storage.local`.
 *
 * It hides nothing itself: the manifest's stylesheet has hidden the framing before the page was
 * drawn (the architecture's DV-01). It reads nothing of the page but that one yes or no, and keeps
 * nothing but the count (the audit's SEC-01 and SEC-04).
 */
import { PAGES_CHANGED_COUNT_KEY, pagesChangedCountFrom } from "./pages-changed-count.ts";
import { pageHasSaleFraming } from "./sale-framing-rules.ts";

/** Add one to the count when the page had sale framing that the stylesheet hid. */
async function countThisPageIfChanged(): Promise<void> {
  if (!pageHasSaleFraming(document)) {
    return;
  }
  const stored = await chrome.storage.local.get(PAGES_CHANGED_COUNT_KEY);
  const previousCount = pagesChangedCountFrom(stored[PAGES_CHANGED_COUNT_KEY]);
  await chrome.storage.local.set({ [PAGES_CHANGED_COUNT_KEY]: previousCount + 1 });
}

countThisPageIfChanged().catch((error: unknown) => {
  // The page is changed all the same; only the count misses this one, as the architecture accepts.
  console.error("No Sale could not count this page:", error);
});
