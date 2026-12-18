/**
 * The shops No Sale works on: a page's host names its shop, and no other host does; the switch
 * turns every shop off under "every shop", and only Amazon under "Amazon alone".
 */
import { describe, expect, it } from "vitest";

import { DEFAULT_SWITCH_STATE, isOnForShop, turnedOff, withScope } from "../src/settings.ts";
import { SHOPS, shopMatchPattern, shopOfHost } from "../src/shops.ts";

describe("shopOfHost", () => {
  it("names each shop by its host", () => {
    expect(shopOfHost("www.amazon.com")).toBe("amazon");
    expect(shopOfHost("www.walmart.com")).toBe("walmart");
    expect(shopOfHost("www.target.com")).toBe("target");
    expect(shopOfHost("www.bestbuy.com")).toBe("bestbuy");
    expect(shopOfHost("www.ebay.com")).toBe("ebay");
    expect(shopOfHost("www.etsy.com")).toBe("etsy");
  });

  it("names no shop for any other host", () => {
    expect(shopOfHost("www.amazon.co.uk")).toBeNull();
    expect(shopOfHost("walmart.com.example.org")).toBeNull();
    expect(shopOfHost("example.com")).toBeNull();
  });

  it("gives each shop one https pattern on its own host", () => {
    expect(SHOPS.map(shopMatchPattern)).toEqual([
      "https://www.amazon.com/*",
      "https://www.walmart.com/*",
      "https://www.target.com/*",
      "https://www.bestbuy.com/*",
      "https://www.ebay.com/*",
      "https://www.etsy.com/*",
    ]);
  });
});

describe("the switch on every shop", () => {
  const offState = turnedOff(DEFAULT_SWITCH_STATE, 1_000);

  it("is on for every shop while on", () => {
    for (const shop of SHOPS) {
      expect(isOnForShop(DEFAULT_SWITCH_STATE, shop), shop).toBe(true);
    }
  });

  it("turns every shop off under every shop", () => {
    for (const shop of SHOPS) {
      expect(isOnForShop(offState, shop), shop).toBe(false);
    }
  });

  it("turns only Amazon off under Amazon alone", () => {
    const amazonAloneOff = withScope(offState, "amazon-alone");
    for (const shop of SHOPS) {
      expect(isOnForShop(amazonAloneOff, shop), shop).toBe(shop !== "amazon");
    }
  });
});
