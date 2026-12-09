/**
 * The counts behind phase 4's signal (the key metrics' DR-03): how many Amazon searches the shopper
 * made, and how many product pages they opened from a search, with No Sale on. Each is a number in
 * `chrome.storage.local` and nothing more: no search term, no product, no time (the audit's SEC-01).
 */

/** The key the number of searches is kept under. */
export const SEARCHES_COUNT_KEY = "searchesCount";

/** The key the number of product pages opened from a search is kept under. */
export const PRODUCT_PAGES_FROM_SEARCH_COUNT_KEY = "productPagesFromSearchCount";

/** What an Amazon page is, for the counts. */
export type VisitKind = "search" | "product-from-search" | "other";

/** A product page's path: `/dp/<id>`, with or without a name before it, or `/gp/product/<id>`. */
const PRODUCT_PATH_PATTERN = /(^|\/)(dp|gp\/product)\/[A-Z0-9]{10}(\/|$)/;

/** The address of Amazon's search page, which a product page may have been opened from. */
const SEARCH_PAGE_ADDRESS_PATTERN = /^https:\/\/www\.amazon\.com\/s(\?|$)/;

/**
 * Say what an Amazon page is, from its path and the address of the page it was opened from.
 *
 * @param pathname - The page's path, as `location.pathname` gives it.
 * @param referrer - The page it was opened from, as `document.referrer` gives it, or "".
 * @returns A search, a product page opened from a search, or other.
 */
export function visitKindOf(pathname: string, referrer: string): VisitKind {
  if (pathname === "/s") {
    return "search";
  }
  const isProductPage = PRODUCT_PATH_PATTERN.test(pathname);
  const isFromASearch = SEARCH_PAGE_ADDRESS_PATTERN.test(referrer);
  return isProductPage && isFromASearch ? "product-from-search" : "other";
}

/**
 * Say the two numbers in the popup, or nothing before the first search.
 *
 * @param searchesCount - How many searches.
 * @param productPagesFromSearchCount - How many product pages were opened from them.
 * @returns The popup's line, or null.
 */
export function searchCountsText(
  searchesCount: number,
  productPagesFromSearchCount: number,
): string | null {
  if (searchesCount === 0 && productPagesFromSearchCount === 0) {
    return null;
  }
  const searchesText = searchesCount === 1 ? "1 search" : `${searchesCount} searches`;
  const pagesText =
    productPagesFromSearchCount === 1
      ? "1 product page"
      : `${productPagesFromSearchCount} product pages`;
  const fromWhat = searchesCount === 1 ? "one" : "them";
  return `${searchesText}, ${pagesText} opened from ${fromWhat}`;
}
