/**
 * The count of pages No Sale changed: the key it is kept under in `chrome.storage.local`, and how a
 * stored value is read. The content script adds to it; from phase 2 the popup shows it; NS-01 is
 * read from it.
 */

/** The key the count is kept under. */
export const PAGES_CHANGED_COUNT_KEY = "pagesChangedCount";

/**
 * Read a stored count, which may be missing or not a count at all, as a whole number of pages.
 *
 * @param storedValue - What `chrome.storage.local` holds under the count's key.
 * @returns The count, or 0 when nothing usable is stored.
 */
export function pagesChangedCountFrom(storedValue: unknown): number {
  const isACount =
    typeof storedValue === "number" && Number.isSafeInteger(storedValue) && storedValue >= 0;
  return isACount ? storedValue : 0;
}
