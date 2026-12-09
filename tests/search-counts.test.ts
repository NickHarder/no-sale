/**
 * The counts behind phase 4's signal (DR-03): which Amazon pages are searches and which product
 * pages were opened from a search, read from the address and the page it was opened from alone,
 * and how the popup says the two numbers.
 */
import { describe, expect, it } from "vitest";

import { searchCountsText, visitKindOf } from "../src/search-counts.ts";

describe("visitKindOf", () => {
  it("reads Amazon's search page as a search", () => {
    expect(visitKindOf("/s", "")).toBe("search");
  });

  it("reads a product page opened from a search as one", () => {
    expect(visitKindOf("/dp/B0CNY1YVDD", "https://www.amazon.com/s?k=air+fryer")).toBe(
      "product-from-search",
    );
    expect(
      visitKindOf("/Chefman-Air-Fryer/dp/B0CNY1YVDD/ref=sr_1_3", "https://www.amazon.com/s?k=a"),
    ).toBe("product-from-search");
  });

  it("reads a product page opened from anywhere else as other", () => {
    expect(visitKindOf("/dp/B0CNY1YVDD", "https://www.amazon.com/gp/cart/view.html")).toBe("other");
    expect(visitKindOf("/dp/B0CNY1YVDD", "https://example.com/s?k=a")).toBe("other");
    expect(visitKindOf("/dp/B0CNY1YVDD", "")).toBe("other");
  });

  it("reads any other page as other", () => {
    expect(visitKindOf("/gp/cart/view.html", "https://www.amazon.com/s?k=a")).toBe("other");
  });
});

describe("searchCountsText", () => {
  it("says both numbers, in the singular where one", () => {
    expect(searchCountsText(1, 1)).toBe("1 search, 1 product page opened from one");
    expect(searchCountsText(12, 30)).toBe("12 searches, 30 product pages opened from them");
  });

  it("says nothing before the first search", () => {
    expect(searchCountsText(0, 0)).toBeNull();
  });
});
