// @vitest-environment happy-dom
/**
 * The rules that hide Amazon's sale framing, held against the saved pages.
 *
 * - EV-01, the price paid untouched: no rule matches `.priceToPay`, an element holding it, or one
 *   inside it, and every sale page keeps a price paid that no rule hides.
 * - EV-02, the framing hidden in every copy: every "was" price, the button that explains it ("Learn
 *   more about Amazon pricing and savings") and every share saved in a price block,
 *   every struck-through price of the product's part of the page, and every card's struck-through
 *   price, its label and its share saved in every carousel, sponsored or not (DV-09), is hidden by
 *   a rule, the hidden "Used" row and the size and colour choices included; the stylesheet has a
 *   rule for each. Each carousel card keeps its price paid, and no card is hidden whole.
 * - EV-03, fail open: on the page with no sale no rule matches anything in the product's own part
 *   or outside the carousels, and the page is not counted, though its carousels' savings of other
 *   products are hidden; in a price block whose price paid is gone no rule matches at all.
 * - NS-01: the count asks only the rules of the page's own sale, never the carousels' rules.
 * - EV-09, badges: every deal badge Amazon's deals system owns is hidden; Amazon's Choice and the
 *   best-seller badge, which are not sales, are not.
 * - EV-10, search cards: each card keeps its price paid and loses its struck-through price, the
 *   label beside it ("List:", "Typical:") and its deal badge, the sponsored carousels inside the
 *   results list included (DV-09); a card with no sale is untouched, and no card is ever hidden
 *   whole.
 * - DV-06, coupons stay: no rule hides a coupon or anything inside one (the owner's call,
 *   2026-12-13).
 * - The wireframes' accessibility floor: a screen reader's copy of a "was" price ("List Price:
 *   $219.99", "List: $88.95") is hidden with it, no link is left with text but nothing to show (a
 *   tab stop with no name), and no rule hides text that is not framing, such as a product's title.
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

/**
 * Where cards sit: every carousel of a product page, sponsored or not, and a search page's list of
 * results, the sponsored carousels inside it included (DV-09).
 */
const CARD_AREA_SELECTOR = "[id^='sims-'], .s-main-slot";

/** A card, in a search page's results or in any carousel, which no rule may hide whole. */
const ANY_CARD_SELECTOR = `${SEARCH_CARD_SELECTOR}, .a-carousel-card`;

/**
 * A struck-through price on a card: Amazon's price marked struck, or a plain struck-through span,
 * as the similar-items carousels write it.
 */
const CARD_STRUCK_PRICE_SELECTOR = ".a-text-price[data-a-strike='true'], .a-text-strike";

/** A card's price paid. */
const CARD_PRICE_PAID_SELECTOR = ".a-price:not(.a-text-price)";

/** The label Amazon writes before a struck-through price on a card. */
const CARD_PRICE_LABEL_PATTERN = /^(List|Typical|Was)( price)?:/;

/**
 * A deal badge on a card, as a shopper reads it, whatever Amazon's markup: the badges the
 * wireframes' list names as sale framing (their open item 4).
 */
const CARD_DEAL_BADGE_TEXT_PATTERN =
  /^(Limited time deal|Deal of the Day|Holiday deal|Deal selling fast)$/i;

/** A card's share saved, as a shopper reads it: "-30%". */
const CARD_SHARE_SAVED_PATTERN = /^-\d{1,2}%$/;

/** A coupon, on a product page or a search card, which stays as Amazon shows it (DV-06). */
const COUPON_SELECTOR = "#couponsInBuybox_feature_div, [data-component-type='s-coupon-component']";

/** Say whether an element sits in a carousel or in a search page's list of results. */
function isInCardArea(element: Element): boolean {
  const isInArea = element.closest(CARD_AREA_SELECTOR) !== null;
  return isInArea;
}

/** Return every card's price paid, in the carousels and the search results. */
function cardPricesPaid(document: Document): Element[] {
  const pricesPaid = Array.from(document.querySelectorAll(CARD_PRICE_PAID_SELECTOR)).filter(
    isInCardArea,
  );
  return pricesPaid;
}

/** Return a search page's cards. */
function searchCards(document: Document): Element[] {
  const cards = Array.from(document.querySelectorAll(SEARCH_CARD_SELECTOR));
  return cards;
}

/**
 * Return the sale framing of every card, in the carousels and the search results: struck prices,
 * the label beside each ("List:"), shares saved ("-30%") and deal badges, Amazon's `.a-badge` or
 * any element that reads as one.
 */
function cardSaleFramingElements(document: Document): Element[] {
  const struckPrices = Array.from(document.querySelectorAll(CARD_STRUCK_PRICE_SELECTOR)).filter(
    isInCardArea,
  );
  const labels = struckPrices.flatMap((struckPrice) =>
    Array.from(struckPrice.parentElement?.children ?? []).filter(
      (sibling) =>
        sibling !== struckPrice &&
        CARD_PRICE_LABEL_PATTERN.test((sibling.textContent ?? "").trim()),
    ),
  );
  const sharesSaved = Array.from(document.querySelectorAll("span, div")).filter(
    (element) =>
      element.children.length === 0 &&
      CARD_SHARE_SAVED_PATTERN.test((element.textContent ?? "").trim()) &&
      isInCardArea(element),
  );
  const dealBadges = Array.from(
    document.querySelectorAll(".a-badge[data-a-badge-type='deal']"),
  ).filter(isInCardArea);
  const dealBadgeWords = Array.from(document.querySelectorAll("span, div")).filter(
    (element) =>
      element.children.length === 0 &&
      CARD_DEAL_BADGE_TEXT_PATTERN.test((element.textContent ?? "").trim()) &&
      isInCardArea(element),
  );
  const spacersAfterSharesSaved = sharesSaved
    .map((shareSaved) => shareSaved.nextElementSibling)
    .filter((sibling): sibling is Element => sibling?.matches(".a-letter-space") === true);
  const spokenLabels = Array.from(document.querySelectorAll(".a-offscreen")).filter(
    (element) =>
      CARD_PRICE_LABEL_PATTERN.test((element.textContent ?? "").trim()) && isInCardArea(element),
  );
  return [
    ...struckPrices,
    ...labels,
    ...sharesSaved,
    ...spacersAfterSharesSaved,
    ...dealBadges,
    ...dealBadgeWords,
    ...spokenLabels,
  ];
}

/** The product's own part of the page, whose struck-through prices are framing. */
const PRODUCT_PART_SELECTOR = "#ppd";

/** Every carousel of a product page, sponsored or not, whose cards are other products. */
const CAROUSEL_SELECTOR = "[id^='sims-']";

/** Return the visible text of each element, for a readable failure. */
function textsOf(elements: readonly Element[]): (string | undefined)[] {
  const texts = elements.map((element) => element.textContent?.replace(/\s+/g, " ").trim());
  return texts;
}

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

/** Return the text of an element that no rule hides, its hidden parts left out. */
function shownTextOf(element: Element): string {
  if (isHiddenByRules(element)) {
    return "";
  }
  const shownText = Array.from(element.childNodes)
    .map((childNode) =>
      childNode instanceof Element ? shownTextOf(childNode) : (childNode.textContent ?? ""),
    )
    .join("");
  return shownText;
}

/**
 * Return the links a rule has emptied: a link that holds text, none of it shown, and no picture,
 * which Chrome would still stop on with Tab, with no name to read.
 */
function emptiedLinks(document: Document): Element[] {
  const links = Array.from(document.querySelectorAll("a[href]")).filter(
    (link) =>
      !isHiddenByRules(link) &&
      link.querySelector("img") === null &&
      (link.textContent ?? "").trim() !== "" &&
      shownTextOf(link).trim() === "",
  );
  return links;
}

/**
 * What a rule may hide: prices, shares saved, the labels and badges of a sale and the countdown a
 * deal badge holds, and nothing else.
 */
const FRAMING_WORDS_PATTERN =
  /\$[\d,]+(\.\d{2})?|-?\d{1,2}%|(List|Typical|Was|New|New Condition)( price| Price)?:|Limited time deal|Deal of the Day|Holiday deal|Deal selling fast|Ends in|NO_OF_[A-Z]+|hours?|minutes?|seconds?|null|\s+/gi;

/** Return the text of an element left once its framing words are taken out, popovers skipped. */
function nonFramingTextOf(element: Element): string {
  const copiedElement = element.cloneNode(true) as Element;
  for (const popover of Array.from(copiedElement.querySelectorAll(".a-popover-preload"))) {
    popover.remove();
  }
  const leftText = (copiedElement.textContent ?? "").replace(FRAMING_WORDS_PATTERN, "");
  return leftText;
}

/** Return the sale framing the page shows: what a shopper must not see. */
function saleFramingElements(document: Document): Element[] {
  const framingInPriceBlocks = Array.from(document.querySelectorAll(PRICE_BLOCK_SELECTOR))
    .filter((priceBlock) => priceBlock.querySelector(".priceToPay") !== null)
    .flatMap((priceBlock) =>
      Array.from(
        priceBlock.querySelectorAll(
          ".basisPrice, .basisPriceLegalMessage, .apex-basisprice-offscreen-label, .savingsPercentage",
        ),
      ),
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

  it("DV-06: are checked against saved pages that hold coupons, on product and search pages", () => {
    const kindsWithCoupons = savedPages()
      .filter((savedPage) => savedPageDocument(savedPage).querySelector(COUPON_SELECTOR) !== null)
      .map((savedPage) => savedPage.kind);
    expect(new Set(kindsWithCoupons)).toEqual(new Set(["product", "search"]));
  });

  it("NS-01: count a page by its own sale, never by the savings in its carousels", () => {
    for (const rule of SALE_FRAMING_RULES) {
      expect(rule.countsThePage, rule.name).toBe(!rule.selector.includes(CAROUSEL_SELECTOR));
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

    it("DV-06: hides no coupon, and nothing inside one", () => {
      for (const coupon of Array.from(document.querySelectorAll(COUPON_SELECTOR))) {
        expect(isHiddenByRules(coupon)).toBe(false);
        expect(elementsMatchedByRules(coupon)).toEqual([]);
      }
    });

    it("EV-01, EV-10: keeps every card's price paid, and never hides a card whole", () => {
      const hiddenPricesPaid = cardPricesPaid(document).filter((pricePaid) =>
        isHiddenByRules(pricePaid),
      );
      expect(hiddenPricesPaid).toEqual([]);
      const hiddenCards = Array.from(document.querySelectorAll(ANY_CARD_SELECTOR)).filter((card) =>
        isHiddenByRules(card),
      );
      expect(hiddenCards).toEqual([]);
    });

    it("the accessibility floor: leaves no link with text but nothing to show", () => {
      const emptied = emptiedLinks(document).map((link) =>
        link.outerHTML.replace(/\s+/g, " ").slice(0, 120),
      );
      expect(emptied).toEqual([]);
    });

    it("hides no text that is not framing, such as a product's title", () => {
      const hiddenText = elementsMatchedByRules(document)
        .map(nonFramingTextOf)
        .filter((leftText) => leftText.length > 0);
      expect(hiddenText).toEqual([]);
    });

    it("EV-01: no rule matches the price paid, an element holding it, or one inside it", () => {
      for (const matchedElement of elementsMatchedByRules(document)) {
        expect(matchedElement.matches(".priceToPay")).toBe(false);
        expect(matchedElement.querySelector(".priceToPay")).toBeNull();
        expect(matchedElement.closest(".priceToPay")).toBeNull();
      }
    });

    if (savedPage.kind === "search") {
      it("EV-10: has cards with a price paid to keep", () => {
        expect(cardPricesPaid(document).length).toBeGreaterThan(0);
      });

      it("EV-10: hides every card's struck-through price, its label, its share saved and its deal badge", () => {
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
            card.querySelector(CARD_STRUCK_PRICE_SELECTOR) === null &&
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
      it("EV-03: matches nothing in the product's own part, nor anywhere outside the carousels", () => {
        const productPart = document.querySelector(PRODUCT_PART_SELECTOR);
        expect(productPart).not.toBeNull();
        if (productPart !== null) {
          expect(elementsMatchedByRules(productPart)).toEqual([]);
        }
        const matchedOutsideCarousels = elementsMatchedByRules(document).filter(
          (matchedElement) => matchedElement.closest(CAROUSEL_SELECTOR) === null,
        );
        expect(matchedOutsideCarousels).toEqual([]);
      });

      it("EV-03, NS-01: is not a sale page to the count, whatever its carousels show", () => {
        expect(pageHasSaleFraming(document)).toBe(false);
      });

      it("DV-09: hides the savings its carousels show for other products", () => {
        const shownFraming = cardSaleFramingElements(document).filter(
          (framingElement) => !isHiddenByRules(framingElement),
        );
        expect(textsOf(shownFraming)).toEqual([]);
      });
    }
  });
}

describe("Amazon's product summary, which a keyboard or a screen reader opens", () => {
  it("loses its list price and countdown and keeps its price", () => {
    document.body.innerHTML = `
      <div id="a-popover-pqvOverlay"><p id="paid"><span>One-time purchase: $89.97</span></p>
      <p id="pqv-price-list-price">List Price: <span class="a-text-strike">$119.99</span></p>
      <p id="pqv-price-deal-end-time">Deal ends: <time>Thursday</time></p></div>`;
    const isHidden = (selector: string): boolean =>
      SALE_FRAMING_RULES.some((rule) => document.querySelector(selector)?.closest(rule.selector));
    expect(isHidden("#pqv-price-list-price")).toBe(true);
    expect(isHidden("#pqv-price-deal-end-time")).toBe(true);
    expect(isHidden("#paid")).toBe(false);
  });
});
