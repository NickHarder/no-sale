/**
 * The shops No Sale works on: a page's host names its shop, and no other host does.
 */
import { describe, expect, it } from "vitest";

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
