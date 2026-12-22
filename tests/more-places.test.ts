// @vitest-environment happy-dom
/**
 * The places the zero-context review found the same framing left showing (its "Next" list): the
 * browsing-history carousel at the foot of nearly every page (`#rhf`), which uses the carousels'
 * markup, and a category page's grid (`#dossier-asin-grid`), which uses the search cards' markup.
 * Each keeps its price paid; its struck-through price, label, share saved and deal badge go.
 * The deals page came later, read live on 2026-12-22: its grid and its "spotlight" rows have cards of
 * their own, with neither markup.
 * The pages are small hand-written copies of that markup, as no saved page holds them yet.
 */
import { describe, expect, it } from "vitest";

import { SALE_FRAMING_RULES } from "../src/sale-framing-rules.ts";

/** Whether a rule hides the element or one around it. */
function isHiddenByRules(element: Element): boolean {
  return SALE_FRAMING_RULES.some((rule) => element.closest(rule.selector) !== null);
}

/** Make a page of the given body. */
function pageWithBody(bodyHtml: string): Document {
  const parsedPage = new DOMParser().parseFromString(
    `<!doctype html><html><body>${bodyHtml}</body></html>`,
    "text/html",
  );
  return parsedPage;
}

const BROWSING_HISTORY_CAROUSEL = `
  <div id="rhf"><ol><li class="a-carousel-card">
    <a id="title" href="/p"><img alt="" src="x.png">An air fryer</a>
    <span id="share" class="_cDEzb_apex-savings-percent_nsC2Z">-21%</span><span id="space" class="a-letter-space"></span>
    <span id="paid" class="a-price"><span class="a-offscreen">$149.00</span><span aria-hidden="true">$149.00</span></span>
    <div id="was-row"><span>List: </span><span class="a-text-strike">$189.00</span></div>
    <div id="badge" class="_c_savingsRioCompliantBadgeWrapper_x">Limited time deal</div>
  </li></ol></div>`;

const CATEGORY_GRID = `
  <div id="dossier-asin-grid"><div data-component-type="s-search-result">
    <h2 id="title">A kettle</h2>
    <span id="paid" class="a-price"><span class="a-offscreen">$59.95</span></span>
    <div id="was-row"><span>List: </span><span class="a-price a-text-price" data-a-strike="true"><span class="a-offscreen">$88.95</span></span></div>
    <span id="badge" class="a-badge" data-a-badge-type="deal">Limited time deal</span>
  </div></div>`;

const DEALS_PAGE_GRID_CARD = `
  <div data-testid="product-card" data-csa-c-owner="DealsX">
    <a data-testid="product-card-link" href="/dp/1"><img id="photo" alt="A thermometer" src="x.png"></a>
    <a data-testid="product-card-link" href="/dp/1"><div><span><div id="badge" data-component="dui-badge"><div role="presentation"><span class="a-size-mini">54% off</span></div><div role="presentation"><span class="a-size-mini">Limited time deal</span></div></div></span></div>
      <div data-testid="price-section"><div><span id="paid" class="a-price"><span id="spoken" class="a-offscreen">Deal Price: $59.99</span><span aria-hidden="true">$59.99</span></span></div>
        <div id="was-row"><span aria-hidden="true" class="a-size-mini a-color-secondary">List: </span><span data-a-strike="true" class="a-price a-text-price"><span class="a-offscreen">List: $129.99</span><span aria-hidden="true">$129.99</span></span></div></div>
      <p id="title">A thermometer</p></a>
    <span id="coupon" class="a-size-mini">You pay $49.99 with coupon</span>
  </div>`;

const DEALS_PAGE_SPOTLIGHT = `
  <div class="a-section dcl-product-detail"><span id="title" class="dcl-product-label">A kitchen screen</span>
    <div class="a-section dcl-badge"><div id="badge" data-component="dui-badge"><div><span>34% off</span></div><div><span>Ends in 02:11:12</span></div></div></div>
    <div class="dcl-price-single"><span id="paid" class="a-price dcl-product-price-new"><span class="a-offscreen">$229.99</span></span><div id="was-row" class="a-section dcl-product-old-price-section"><span class="dcl-product-old-price-label aok-offscreen">List:</span><span class="a-price a-text-price dcl-product-price-old" data-a-strike="true"><span class="a-offscreen">$349.99</span></span></div></div></div>`;

describe("the review's next places", () => {
  it("the browsing-history carousel loses its framing and keeps its price paid", () => {
    const page = pageWithBody(BROWSING_HISTORY_CAROUSEL);
    for (const framingId of ["share", "space", "was-row", "badge"]) {
      expect(isHiddenByRules(page.getElementById(framingId) as Element), framingId).toBe(true);
    }
    for (const keptId of ["paid", "title"]) {
      expect(isHiddenByRules(page.getElementById(keptId) as Element), keptId).toBe(false);
    }
  });

  it("a category page's grid loses its framing and keeps its price paid", () => {
    const page = pageWithBody(CATEGORY_GRID);
    for (const framingId of ["was-row", "badge"]) {
      expect(isHiddenByRules(page.getElementById(framingId) as Element), framingId).toBe(true);
    }
    for (const keptId of ["paid", "title"]) {
      expect(isHiddenByRules(page.getElementById(keptId) as Element), keptId).toBe(false);
    }
  });

  it("the deals page's cards lose their framing and keep their price paid and coupon", () => {
    for (const bodyHtml of [DEALS_PAGE_GRID_CARD, DEALS_PAGE_SPOTLIGHT]) {
      const page = pageWithBody(bodyHtml);
      for (const framingId of ["was-row", "badge"]) {
        expect(isHiddenByRules(page.getElementById(framingId) as Element), framingId).toBe(true);
      }
      for (const keptId of ["paid", "title", "photo", "coupon"]) {
        const kept = page.getElementById(keptId);
        expect(kept !== null && isHiddenByRules(kept), keptId).toBe(false);
      }
    }
  });
});
