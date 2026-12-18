/**
 * The shops No Sale works on, and how a page's address names one. The manifest's content scripts
 * run on exactly these hosts and no other (the audit's SEC-04): `tests/extension-package.test.ts`
 * holds the manifest to this list.
 */

/** A shop No Sale works on. */
export type Shop = "amazon" | "walmart" | "target" | "bestbuy" | "ebay" | "etsy";

/** Every shop, in the order the store listing names them. */
export const SHOPS: readonly Shop[] = ["amazon", "walmart", "target", "bestbuy", "ebay", "etsy"];

/** The host of each shop's pages: the US site, as Amazon's has always been. */
export const SHOP_HOSTS: Readonly<Record<Shop, string>> = {
  amazon: "www.amazon.com",
  walmart: "www.walmart.com",
  target: "www.target.com",
  bestbuy: "www.bestbuy.com",
  ebay: "www.ebay.com",
  etsy: "www.etsy.com",
};

/** The name a shopper knows each shop by, for the pages No Sale shows. */
export const SHOP_DISPLAY_NAMES: Readonly<Record<Shop, string>> = {
  amazon: "Amazon",
  walmart: "Walmart",
  target: "Target",
  bestbuy: "Best Buy",
  ebay: "eBay",
  etsy: "Etsy",
};

/**
 * Say which shop a host belongs to.
 *
 * @param hostname - The page's host, as `location.hostname` gives it.
 * @returns The shop, or null for a host No Sale does not run on.
 */
export function shopOfHost(hostname: string): Shop | null {
  const matchingShop = SHOPS.find((shop) => SHOP_HOSTS[shop] === hostname);
  return matchingShop ?? null;
}

/**
 * The address pattern a content script of the manifest matches for a shop.
 *
 * @param shop - The shop.
 * @returns Its pages, as `content_scripts[].matches` writes them.
 */
export function shopMatchPattern(shop: Shop): string {
  const matchPattern = `https://${SHOP_HOSTS[shop]}/*`;
  return matchPattern;
}
