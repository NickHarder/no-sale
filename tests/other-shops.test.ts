// @vitest-environment happy-dom
/**
 * The shops beside Amazon (`src/other-shops-rules.ts`), held against copies of their own markup
 * (`shop-page-copies.ts`), in happy-dom.
 *
 * - The framing goes: every "was" price, "You save", share off and sale badge is hidden by a rule
 *   of the shop's stylesheet, or marked by its text rules (the stylesheet hides what is marked).
 * - The price paid stays: no rule hides it or anything holding it, and nothing marks it
 *   (EV-01, for every shop).
 * - What is not a sale stays: "Best seller", "Overall pick", "Highly rated", delivery badges, the
 *   title, and eBay's "Save up to 15% when you buy more", which is an offer for buying more, like a
 *   coupon (DV-06).
 * - The switch: with the switched-off mark on the page, no rule matches, the marked rule included.
 */
import { describe, expect, it } from "vitest";

import {
  MARKED_FRAMING_ATTRIBUTE,
  OTHER_SHOPS_RULES,
  textFramingElements,
} from "../src/other-shops-rules.ts";
import { pageHasSaleFraming, SWITCHED_OFF_ATTRIBUTE } from "../src/sale-framing-rules.ts";
import { pricePaidSelectorForShop, stylesheetRulesForShop } from "../src/shop-rules.ts";
import { SHOPS, type Shop } from "../src/shops.ts";
import { URGENCY_ATTRIBUTE, urgencyElements } from "../src/urgency-rules.ts";
import { SHOP_PAGE_COPIES, type ShopPageCopy } from "./shop-page-copies.ts";

/** Say whether a selector holds a `:has(` inside the brackets of another. */
function hasNestedHas(selector: string): boolean {
  let openHasDepths = 0;
  const bracketKinds: boolean[] = [];
  for (let characterIndex = 0; characterIndex < selector.length; characterIndex++) {
    const character = selector[characterIndex];
    if (character === "(") {
      const opensHas = selector.slice(Math.max(0, characterIndex - 4), characterIndex) === ":has";
      if (opensHas && openHasDepths > 0) {
        return true;
      }
      bracketKinds.push(opensHas);
      openHasDepths += opensHas ? 1 : 0;
    }
    if (character === ")") {
      const closedHas = bracketKinds.pop() === true;
      openHasDepths -= closedHas ? 1 : 0;
    }
  }
  return false;
}

/** Make a page of the given body, its text framing marked as the content script marks it. */
function markedPage(copy: ShopPageCopy): Document {
  const page = new DOMParser().parseFromString(
    `<!doctype html><html><body>${copy.bodyHtml}</body></html>`,
    "text/html",
  );
  for (const element of textFramingElements(page, OTHER_SHOPS_RULES[copy.shop])) {
    element.setAttribute(MARKED_FRAMING_ATTRIBUTE, "");
  }
  for (const line of urgencyElements(page, pricePaidSelectorForShop(copy.shop))) {
    line.element.setAttribute(URGENCY_ATTRIBUTE, line.kind);
  }
  return page;
}

/** Whether the shop's stylesheet hides the element, or an element around it. */
function isHiddenOn(shop: Shop, element: Element): boolean {
  const isHidden = stylesheetRulesForShop(shop).some(
    (rule) => element.closest(rule.selector) !== null,
  );
  return isHidden;
}

/** Return the element with an id, failing the test when the copy lacks it. */
function elementById(page: Document, elementId: string): Element {
  const element = page.getElementById(elementId);
  expect(element, elementId).not.toBeNull();
  return element as Element;
}

describe("the shops beside Amazon", () => {
  for (const copy of SHOP_PAGE_COPIES) {
    describe(`${copy.shop}: ${copy.title}`, () => {
      it("hides every piece of the framing", () => {
        const page = markedPage(copy);
        for (const hiddenId of copy.hiddenIds) {
          expect(isHiddenOn(copy.shop, elementById(page, hiddenId)), hiddenId).toBe(true);
        }
      });

      it("keeps the price paid and what is not a sale", () => {
        const page = markedPage(copy);
        for (const keptId of copy.keptIds) {
          expect(isHiddenOn(copy.shop, elementById(page, keptId)), keptId).toBe(false);
        }
      });

      it("counts the page as changed", () => {
        const page = markedPage(copy);
        expect(pageHasSaleFraming(page, stylesheetRulesForShop(copy.shop))).toBe(true);
      });

      it("hides nothing once switched off", () => {
        const page = markedPage(copy);
        page.documentElement.setAttribute(SWITCHED_OFF_ATTRIBUTE, "");
        for (const hiddenId of copy.hiddenIds) {
          expect(isHiddenOn(copy.shop, elementById(page, hiddenId)), hiddenId).toBe(false);
        }
      });
    });
  }

  it("each shop's text rules leave a page with no sale unmarked", () => {
    const page = new DOMParser().parseFromString(
      `<!doctype html><html><body>
        <span data-testid="badgeTagComponent">Popular pick</span>
        <div data-test="text-quill"><span data-test="text-quill-insert-0">$24.99</span></div>
        <button data-testid="badge-container">New</button>
        <span class="signal">Almost gone</span>
      </body></html>`,
      "text/html",
    );
    for (const shopRules of Object.values(OTHER_SHOPS_RULES)) {
      expect(textFramingElements(page, shopRules)).toEqual([]);
    }
  });

  it("no rule of any shop nests a :has() in a :has(), which Chromium drops whole", () => {
    for (const shop of SHOPS) {
      for (const rule of stylesheetRulesForShop(shop)) {
        expect(hasNestedHas(rule.selector), rule.name).toBe(false);
      }
    }
  });

  it("every rule of every shop waits on the switch and guards the price paid", () => {
    for (const [shop, shopRules] of Object.entries(OTHER_SHOPS_RULES)) {
      for (const rule of stylesheetRulesForShop(shop as Shop)) {
        // The pressure rules also wait on the shopper's choice, a second :not() on the same root.
        expect(rule.selector, rule.name).toMatch(/^html:not\(\[data-no-sale-off\]\)[ :]/);
        // The marked rules hide what the content script marked, and it asks the guard before marking.
        if (!["marked-framing", "marked-urgency", "marked-low-stock"].includes(rule.name)) {
          expect(rule.selector, rule.name).toContain(`:not(:has(${shopRules.pricePaidSelector}))`);
        }
      }
    }
  });
});
