// @vitest-environment happy-dom
/**
 * The places the zero-context review found the same framing left showing (its "Next" list): the
 * browsing-history carousel at the foot of nearly every page (`#rhf`), which uses the carousels'
 * markup, and a category page's grid (`#dossier-asin-grid`), which uses the search cards' markup.
 * Each keeps its price paid; its struck-through price, label, share saved and deal badge go.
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
});
