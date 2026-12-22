// @vitest-environment happy-dom
/**
 * What a screen reader says of the price paid (`src/spoken-prices.ts`): the price alone, with the
 * sale's words gone, and the shop's own words back when No Sale is switched off.
 */
import { describe, expect, it } from "vitest";

import { spokenPrices, withoutSaleWords } from "../src/spoken-prices.ts";

describe("withoutSaleWords", () => {
  it("leaves the price paid and takes the sale out of each shop's sentence", () => {
    expect(withoutSaleWords("Price Now $79.98 Was $129.00")).toBe("Price $79.98");
    expect(withoutSaleWords("current price Now $1,134.00, Was $1,149.00")).toBe(
      "current price $1,134.00",
    );
    expect(withoutSaleWords("Sage, $59.00, was $69.00, Condition New")).toBe(
      "Sage, $59.00, Condition New",
    );
    expect(withoutSaleWords("In 1K+ people's carts, Rollback, Air Fryer $44.96 Was $49.96")).toBe(
      "Air Fryer $44.96",
    );
    expect(withoutSaleWords("$19.97 with 90 percent savings")).toBe("$19.97");
  });

  it("says a card's price on Amazon's deals page as a price", () => {
    document.body.innerHTML = `<div data-testid="price-section"><span class="a-price"><span id="paid" class="a-offscreen">Deal Price: $59.99</span></span></div>`;
    spokenPrices("amazon").shorten(document.body);
    expect(document.querySelector("#paid")?.textContent).toBe("$59.99");
  });

  it("leaves a sentence with no sale as it is", () => {
    for (const sentence of ["Price $139.00", "Sage, $59.00, Condition New", "$19.97"]) {
      expect(withoutSaleWords(sentence)).toBe(sentence);
    }
  });
});

describe("spokenPrices", () => {
  /** Give the page one Walmart card's spoken price. */
  function spokenCard(): Element {
    document.body.innerHTML = `<span data-testid="unified-global-product-price-a11y-text">Price Now $79.98 Was $129.00</span>`;
    return document.querySelector("span") as Element;
  }

  it("shortens, and gives the shop's words back", () => {
    const spokenPrice = spokenCard();
    const keeper = spokenPrices("walmart");
    keeper.shorten(document.body);
    expect(spokenPrice.textContent).toBe("Price $79.98");
    keeper.restore();
    expect(spokenPrice.textContent).toBe("Price Now $79.98 Was $129.00");
  });

  it("reads Walmart's link names in a heading, and the Now of its product page", () => {
    document.body.innerHTML = `
      <a link-identifier="1" href="/ip/1"><span><h3>Knit Sweater $45.99 Was $64.99</h3></span></a>
      <span data-testid="price-wrap"><span><span itemprop="price">Now $17.99</span></span></span>`;
    spokenPrices("walmart").shorten(document.body);
    expect(document.querySelector("h3")?.textContent).toBe("Knit Sweater $45.99");
    expect(document.querySelector("[itemprop='price']")?.textContent).toBe("$17.99");
  });

  it("takes the share saved out of Amazon's product summary, and leaves its price", () => {
    document.body.innerHTML = `
      <div id="a-popover-pqvOverlay"><h2 id="pqv-price">Price</h2>
      <p id="paid"><span>One-time purchase: $89.99</span> 31% Savings </p></div><p id="review">31% Savings</p>`;
    spokenPrices("amazon").shorten(document.body);
    expect(document.querySelector("#paid")?.textContent?.trim()).toBe("One-time purchase: $89.99");
    expect(document.querySelector("#review")?.textContent).toBe("31% Savings");
  });

  it("leaves words the shop has written since", () => {
    const spokenPrice = spokenCard();
    const keeper = spokenPrices("walmart");
    keeper.shorten(document.body);
    if (spokenPrice.firstChild !== null) {
      spokenPrice.firstChild.nodeValue = "Price $90.00";
    }
    keeper.restore();
    expect(spokenPrice.textContent).toBe("Price $90.00");
  });

  it("says Etsy's sale price as a price, and gives its words back", () => {
    document.body.innerHTML = `<p class="wt-text-slime lc-price"><span id="paid" class="wt-screen-reader-only"> Sale Price $11.00 </span></p><h3 id="name">Sale Price Tag Mug</h3>`;
    const keeper = spokenPrices("etsy");
    keeper.shorten(document.body);
    expect(document.querySelector("#paid")?.textContent?.trim()).toBe("Price $11.00");
    expect(document.querySelector("#name")?.textContent).toBe("Sale Price Tag Mug");
    keeper.restore();
    expect(document.querySelector("#paid")?.textContent?.trim()).toBe("Sale Price $11.00");
  });

  it("does nothing on a shop whose spoken prices name no sale", () => {
    const spokenPrice = spokenCard();
    spokenPrices("bestbuy").shorten(document.body);
    expect(spokenPrice.textContent).toBe("Price Now $79.98 Was $129.00");
  });
});
