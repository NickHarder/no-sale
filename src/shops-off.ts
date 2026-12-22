/**
 * The shops the shopper has turned No Sale off for, one by one, while the switch stays on for the
 * rest. Kept in `chrome.storage.local` as a list of shop names; written by the popup, read by the
 * content script. The popup learns which shop is in front of it by asking that page's content
 * script, so it needs no permission to read tabs.
 */
import { SHOPS, type Shop } from "./shops.ts";

/** The key the list is kept under. */
export const SHOPS_OFF_KEY = "noSaleShopsOff";

/** What the popup asks the page in front of it. */
export const WHICH_SHOP_QUESTION = "no-sale:which-shop";

/**
 * Read the stored list; anything that is not a shop No Sale knows is dropped, so an unreadable
 * list leaves No Sale on everywhere, as an unreadable switch does.
 *
 * @param storedValue - What storage holds under the key.
 * @returns The shops turned off, in the order the store listing names them.
 */
export function shopsOffFrom(storedValue: unknown): readonly Shop[] {
  if (!Array.isArray(storedValue)) {
    return [];
  }
  return SHOPS.filter((shop) => storedValue.includes(shop));
}

/**
 * Turn No Sale off or on for one shop.
 *
 * @param shopsOff - The shops turned off before.
 * @param shop - The shop to change.
 * @param isOn - Whether No Sale is on there from now on.
 * @returns The shops turned off after.
 */
export function withShop(shopsOff: readonly Shop[], shop: Shop, isOn: boolean): readonly Shop[] {
  return SHOPS.filter((each) => (each === shop ? !isOn : shopsOff.includes(each)));
}
