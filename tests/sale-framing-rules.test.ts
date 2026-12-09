// @vitest-environment happy-dom
/**
 * The rules that hide Amazon's sale framing, held against the saved pages.
 *
 * - EV-01, the price paid untouched: no rule matches `.priceToPay`, an element holding it, or one
 *   inside it, and every sale page keeps a price paid that no rule hides.
 * - EV-02, the framing hidden in every copy: every "was" price and share saved in a price block,
 *   and every struck-through price of the product's part of the page, is hidden by a rule, the
 *   hidden "Used" row and the size and colour choices included; the stylesheet has a rule for each.
 * - EV-03, fail open: on the page with no sale no rule matches anything, and in a price block whose
 *   price paid is gone no rule matches at all.
 * - EV-09, badges: every deal badge Amazon's deals system owns is hidden; Amazon's Choice and the
 *   best-seller badge, which are not sales, are not.
 * - EV-10, search cards: each card keeps its price paid and loses its struck-through price, the
 *   label beside it ("List:", "Typical:") and its deal badge; a card with no sale is untouched, and
 *   no card is ever hidden whole.
 */
import { describe, expect, it } from "vitest";

import {
  pageHasSaleFraming,
  SALE_FRAMING_RULES,
  SWITCHED_OFF_ATTRIBUTE,
  stylesheetText,
} from "../src/sale-framing-rules.ts";
import { savedPageDocument, savedPages } from "./saved-pages.ts";

/** The price block of a product page, which may appear more than once (ARCH-02). */
const PRICE_BLOCK_SELECTOR = "#corePriceDisplay_desktop_feature_div";

/** A deal badge of the product page, as Amazon's deals system marks it (DQ-04). */
const DEAL_BADGE_SELECTOR = "#ppd .dealBadge[data-csa-c-owner='DealsX']";

/** Badges that are not a sale, which no rule may hide (DQ-04). */
const NOT_A_SALE_BADGE_SELECTOR =
  "#acBadge_feature_div, #zeitgeistBadge_feature_div, .a-badge[data-a-badge-type='status']";

/** A card of a search page's results. */
const SEARCH_CARD_SELECTOR = "[data-component-type='s-search-result']";

/** The label Amazon writes before a struck-through price on a card. */
const CARD_PRICE_LABEL_PATTERN = /^(List|Typical|Was)( price)?:/;

/** Return a search page's cards. */
function searchCards(document: Document): Element[] {
  const cards = Array.from(document.querySelectorAll(SEARCH_CARD_SELECTOR));
  return cards;
}

/** Return the sale framing of a search page's cards: struck prices, their labels, deal badges. */
function cardSaleFramingElements(document: Document): Element[] {
  const struckPrices = Array.from(
    document.querySelectorAll(`${SEARCH_CARD_SELECTOR} .a-text-price[data-a-strike='true']`),
  );
  const labels = struckPrices
    .map((struckPrice) => struckPrice.previousElementSibling)
    .filter(
      (label): label is Element =>
        label !== null && CARD_PRICE_LABEL_PATTERN.test((label.textContent ?? "").trim()),
    );
  const dealBadges = Array.from(
    document.querySelectorAll(`${SEARCH_CARD_SELECTOR} .a-badge[data-a-badge-type='deal']`),
  );
  return [...struckPrices, ...labels, ...dealBadges];
}

/** Where struck-through prices belong to the product page: its main part and its carousels. */
const PRODUCT_PART_SELECTOR = "#ppd, [id^='sims-simsContainer_feature_div']";

/** Return every element a rule matches in the document. */
function elementsMatchedByRules(document: ParentNode): Element[] {
  const matchedElements = SALE_FRAMING_RULES.flatMap((rule) =>
    Array.from(document.querySelectorAll(rule.selector)),
  );
  return matchedElements;
}

/** Say whether an element is hidden: it, or an element around it, is matched by a rule. */
function isHiddenByRules(element: Element): boolean {
  const isHidden = SALE_FRAMING_RULES.some((rule) => element.closest(rule.selector) !== null);
  return isHidden;
}

/** Return the sale framing the page shows: what a shopper must not see. */
function saleFramingElements(document: Document): Element[] {
  const framingInPriceBlocks = Array.from(document.querySelectorAll(PRICE_BLOCK_SELECTOR))
    .filter((priceBlock) => priceBlock.querySelector(".priceToPay") !== null)
    .flatMap((priceBlock) =>
      Array.from(priceBlock.querySelectorAll(".basisPrice, .savingsPercentage")),
    );
  const struckPricesOfTheProduct = Array.from(
    document.querySelectorAll(".a-text-price[data-a-strike='true']"),
  ).filter((struckPrice) => struckPrice.closest(PRODUCT_PART_SELECTOR) !== null);
  const dealBadges = Array.from(document.querySelectorAll(DEAL_BADGE_SELECTOR));
  return [
    ...framingInPriceBlocks,
    ...struckPricesOfTheProduct,
    ...dealBadges,
    ...cardSaleFramingElements(document),
  ];
}

describe("the sale framing rules", () => {
  it("are each written into the stylesheet as hidden", () => {
    const stylesheet = stylesheetText(SALE_FRAMING_RULES);
    for (const rule of SALE_FRAMING_RULES) {
      expect(stylesheet).toContain(`${rule.selector} { display: none !important; }`);
    }
  });

  it("EV-08: each apply only while No Sale is on, so the switch turns every one off", () => {
    for (const rule of SALE_FRAMING_RULES) {
      expect(rule.selector.startsWith(`html:not([${SWITCHED_OFF_ATTRIBUTE}]) `)).toBe(true);
    }
  });

  it("EV-08: match nothing on a sale page once the switch's mark is on the page", () => {
    const saleDocuments = savedPages()
      .filter((savedPage) => savedPage.hasSale)
      .map(savedPageDocument);
    for (const saleDocument of saleDocuments) {
      saleDocument.documentElement.setAttribute(SWITCHED_OFF_ATTRIBUTE, "");
      expect(elementsMatchedByRules(saleDocument)).toEqual([]);
    }
  });

  it("each guard the price paid inside their own selector", () => {
    for (const rule of SALE_FRAMING_RULES) {
      expect(rule.selector).toContain(":not(:has(.priceToPay))");
    }
  });
});

for (const savedPage of savedPages()) {
  describe(`${savedPage.fileName}: ${savedPage.shows}`, () => {
    const document = savedPageDocument(savedPage);

    it("EV-09: hides no badge that is not a sale", () => {
      const hiddenNotASaleBadges = Array.from(
        document.querySelectorAll(NOT_A_SALE_BADGE_SELECTOR),
      ).filter((badge) => isHiddenByRules(badge));
      expect(hiddenNotASaleBadges).toEqual([]);
    });

    it("EV-01: no rule matches the price paid, an element holding it, or one inside it", () => {
      for (const matchedElement of elementsMatchedByRules(document)) {
        expect(matchedElement.matches(".priceToPay")).toBe(false);
        expect(matchedElement.querySelector(".priceToPay")).toBeNull();
        expect(matchedElement.closest(".priceToPay")).toBeNull();
      }
    });

    if (savedPage.kind === "search") {
      it("EV-10: keeps every card's price paid", () => {
        const pricesPaid = searchCards(document).flatMap((card) =>
          Array.from(card.querySelectorAll(".a-price:not(.a-text-price)")),
        );
        expect(pricesPaid.length).toBeGreaterThan(0);
        expect(pricesPaid.filter((pricePaid) => isHiddenByRules(pricePaid))).toEqual([]);
      });

      it("EV-10: hides every card's struck-through price, its label and its deal badge", () => {
        const framingElements = cardSaleFramingElements(document);
        expect(framingElements.length).toBeGreaterThan(0);
        const shownFraming = framingElements
          .filter((framingElement) => !isHiddenByRules(framingElement))
          .map((framingElement) => framingElement.textContent?.replace(/\s+/g, " ").trim());
        expect(shownFraming).toEqual([]);
      });

      it("EV-10: is seen by the content script's question", () => {
        expect(pageHasSaleFraming(document)).toBe(true);
      });

      it("EV-10: hides the label beside each struck-through price", () => {
        const labels = cardSaleFramingElements(document).filter((element) =>
          CARD_PRICE_LABEL_PATTERN.test((element.textContent ?? "").trim()),
        );
        expect(labels.length).toBeGreaterThan(0);
        expect(labels.filter((label) => !isHiddenByRules(label))).toEqual([]);
      });

      it("EV-10: changes nothing in a card with no sale, and never hides a card whole", () => {
        const cards = searchCards(document);
        const cardsWithNoSale = cards.filter(
          (card) =>
            card.querySelector(".a-text-price[data-a-strike='true']") === null &&
            card.querySelector(".a-badge[data-a-badge-type='deal']") === null,
        );
        expect(cardsWithNoSale.length).toBeGreaterThan(0);
        for (const card of cardsWithNoSale) {
          expect(elementsMatchedByRules(card)).toEqual([]);
        }
        expect(cards.filter((card) => isHiddenByRules(card))).toEqual([]);
      });
    } else if (savedPage.hasSale) {
      it("EV-01: keeps a price paid that no rule hides", () => {
        const shownPricesPaid = Array.from(document.querySelectorAll(".priceToPay")).filter(
          (pricePaid) => !isHiddenByRules(pricePaid),
        );
        expect(shownPricesPaid.length).toBeGreaterThan(0);
      });

      it("EV-02: hides every 'was' price, share saved and struck-through price", () => {
        const framingElements = saleFramingElements(document);
        expect(framingElements.length).toBeGreaterThan(0);
        const shownFraming = framingElements
          .filter((framingElement) => !isHiddenByRules(framingElement))
          .map((framingElement) => framingElement.textContent?.replace(/\s+/g, " ").trim());
        expect(shownFraming).toEqual([]);
      });

      it("EV-09: hides every deal badge on the page", () => {
        const shownDealBadges = Array.from(document.querySelectorAll(DEAL_BADGE_SELECTOR)).filter(
          (dealBadge) => !isHiddenByRules(dealBadge),
        );
        expect(shownDealBadges).toEqual([]);
      });

      it("EV-02: is seen by the content script's question", () => {
        expect(pageHasSaleFraming(document)).toBe(true);
      });

      it("EV-03: matches nothing in a price block whose price paid is gone", () => {
        const pageWithoutPricePaid = savedPageDocument(savedPage);
        for (const pricePaid of Array.from(pageWithoutPricePaid.querySelectorAll(".priceToPay"))) {
          pricePaid.remove();
        }
        const matchedInPriceBlocks = elementsMatchedByRules(pageWithoutPricePaid).filter(
          (matchedElement) => matchedElement.closest(PRICE_BLOCK_SELECTOR) !== null,
        );
        expect(matchedInPriceBlocks).toEqual([]);
      });
    } else {
      it("EV-03: matches nothing at all on a page with no sale", () => {
        expect(elementsMatchedByRules(document)).toEqual([]);
        expect(pageHasSaleFraming(document)).toBe(false);
      });
    }
  });
}
