/**
 * The sale framing No Sale hides on the shops beside Amazon: Walmart, Target, Best Buy, eBay and
 * Etsy. Each selector was read from the shop's own pages, a search and a product page with a sale
 * (eBay's also from its deals, category and store pages, Etsy's from its home page),
 * on 2026-12-18
 * and again on 2026-12-22 (Etsy's only on the first); `tests/other-shops.test.ts` holds them against copies of that markup.
 *
 * Two kinds of rule:
 *
 * - **Stylesheet rules** (`SaleFramingRule`), where the shop marks its framing in its markup
 *   (Best Buy's `price-block-savings`, eBay's struck price, Etsy's "original price" line). The build
 *   writes them into the shop's stylesheet, so they are hidden before the page is first drawn, as
 *   on Amazon.
 * - **Text rules** (`TextFramingRule`), where the shop's markup does not tell a sale badge from any
 *   other: Walmart's "Deal" badge and "Best seller" badge are the same element; Target writes
 *   "reg $69.99" as plain text pieces. The content script reads the words of the elements a text
 *   rule names, marks the ones that are framing with `MARKED_FRAMING_ATTRIBUTE`, and the
 *   stylesheet hides what is marked. Cards added as the page scrolls are marked as they arrive.
 *
 * Every rule of a shop ends with that shop's guard, so it never hides an element that holds the
 * price paid, and the content script asks the same guard before marking (EV-01's invariant, for
 * every shop). Like Amazon's, every rule waits on the switch.
 */
import { type SaleFramingRule, SWITCHED_OFF_ATTRIBUTE } from "./sale-framing-rules.ts";
import type { Shop } from "./shops.ts";

/** The start of every rule: the page carries no switched-off mark. */
const WHILE_SWITCHED_ON = `html:not([${SWITCHED_OFF_ATTRIBUTE}])`;

/** The mark the content script puts on an element a text rule found to be sale framing. */
export const MARKED_FRAMING_ATTRIBUTE = "data-no-sale-framing";

/** What a text rule hides of an element whose words match: itself, or itself and the next one. */
export type TextRuleReach = "itself" | "itself-and-next-sibling";

/** A rule that reads words: elements to read, the words that make one framing, and what to hide. */
export interface TextFramingRule {
  readonly name: string;
  readonly candidateSelector: string;
  readonly framingWordsPattern: RegExp;
  readonly reach: TextRuleReach;
  readonly reason: string;
}

/** What No Sale knows of one shop beside Amazon. */
export interface ShopFramingRules {
  readonly pricePaidSelector: string;
  readonly stylesheetRules: readonly SaleFramingRule[];
  readonly textRules: readonly TextFramingRule[];
}

/** Make a stylesheet rule of a shop: switch first, the shop's guard last. */
function shopRule(
  pricePaidSelector: string,
  name: string,
  selector: string,
  reason: string,
): SaleFramingRule {
  const rule: SaleFramingRule = {
    name,
    selector: `${WHILE_SWITCHED_ON} ${selector}:not(:has(${pricePaidSelector}))`,
    reason,
    countsThePage: true,
  };
  return rule;
}

/** Walmart's price paid: the product page's, a search card's, a sponsored card's. */
const WALMART_PRICE_PAID =
  "[itemprop='price'], [data-testid='ugpp-reduced-price-display'], [data-test-id='gpt-main-price-display']";

/**
 * Target's price paid: the product page's, and the first piece of a price line that goes on
 * (" reg $69.99"). A piece alone on its line is a price no rule reads as framing, or the words of a
 * "Sale" or "$30 off" tag, which must not count as a price. Chromium drops a rule whose `:has()`
 * holds another, so the guard says it by position.
 */
const TARGET_PRICE_PAID =
  "[data-test='product-price'], [data-test='text-quill-insert-0']:first-child:not(:only-child)";

/** Best Buy's price paid, on cards and the product page alike. */
const BEST_BUY_PRICE_PAID = "[data-testid='price-block-customer-price']";

/** eBay's price paid: a search card's, a listing's. */
const EBAY_PRICE_PAID =
  ".su-item-card__price, .s-item__price, [data-testid='x-price-primary'], .dne-itemtile-price, .bsig__price--displayprice, .str-item-card__property-displayPrice";

/** Etsy's price paid: a card's sale price, a listing's price. */
const ETSY_PRICE_PAID = ".lc-price:not(.search-collage-promotion-price), .wt-text-title-larger";

/** Walmart: the struck "was" price, "You save", the "Now" before a reduced price, Rollback. */
const WALMART: ShopFramingRules = {
  pricePaidSelector: WALMART_PRICE_PAID,
  stylesheetRules: [
    shopRule(
      WALMART_PRICE_PAID,
      "walmart-card-was-price",
      "[data-testid='ugpp-was-price']",
      "A search card's struck-through price beside its price paid.",
    ),
    shopRule(
      WALMART_PRICE_PAID,
      "walmart-card-now-word",
      "[data-testid='ugpp-reduced-price']:has([data-testid='ugpp-was-price']) > span > span.mr1:first-child",
      'The "Now" Walmart writes before a reduced price on a search card.',
    ),
    shopRule(
      WALMART_PRICE_PAID,
      "walmart-sponsored-was-price",
      "[data-test-id='gpt-was-price-container']",
      "A sponsored card's struck-through price.",
    ),
    shopRule(
      WALMART_PRICE_PAID,
      "walmart-sponsored-now-word",
      "[data-test-id='gpt-main-price-display'] > span.mr1:first-child",
      'The "Now" before a sponsored card\'s reduced price.',
    ),
    shopRule(
      WALMART_PRICE_PAID,
      "walmart-sponsored-you-save",
      "[data-test-id='gpt-dollar-saving-container']",
      'A sponsored card\'s "You save $10.00".',
    ),
    shopRule(
      WALMART_PRICE_PAID,
      "walmart-sponsored-you-save-spoken",
      "[data-test-id='gpt-price-flex-container'] > span:has(+ [data-test-id='gpt-dollar-saving-container'])",
      "The screen reader's copy of a sponsored card's \"You save $10.00\", beside the visible one.",
    ),
    shopRule(
      WALMART_PRICE_PAID,
      "walmart-product-was-price",
      "section[data-dca-ctx='pricingInformation'] div:has(> [data-seo-id='strike-through-price'])",
      'The product page\'s struck-through price, the screen reader\'s "was $149.00" and the "ⓘ" that explains it.',
    ),
    shopRule(
      WALMART_PRICE_PAID,
      "walmart-product-you-save",
      "section[data-dca-ctx='pricingInformation'] [data-testid='dollar-saving']",
      'The product page\'s "You save $15.00".',
    ),
    shopRule(
      WALMART_PRICE_PAID,
      "walmart-product-you-save-spoken",
      "section[data-dca-ctx='pricingInformation'] [data-testid='price-wrap'] + span",
      'The screen reader\'s copy of "You save $15.00", beside the price paid.',
    ),
    shopRule(
      WALMART_PRICE_PAID,
      "walmart-choice-was-price",
      "[data-testid^='variant-tile-price-text'] ~ .strike",
      "The struck-through price under each colour or size choice.",
    ),
    shopRule(
      WALMART_PRICE_PAID,
      "walmart-rollback-badge",
      "[data-testid='badgeTagComponent']:has(.ld-Rollback)",
      'The "Rollback" badge, which Walmart marks with its own icon.',
    ),
  ],
  textRules: [
    {
      name: "walmart-deal-badge",
      candidateSelector: "[data-testid='badgeTagComponent']",
      framingWordsPattern:
        /^(rollback|clearance|reduced price|price drop|special buy|(flash |holiday |early )?deals?)$/i,
      reach: "itself",
      reason:
        'A badge that says "Deal", "Clearance" or "Reduced price"; "Best seller", "Overall pick" and the delivery badges are the same element, and stay.',
    },
  ],
};

/** Target: "reg $69.99", "Sale", "save $30.00 (43% off)", "$30 off". */
const TARGET: ShopFramingRules = {
  pricePaidSelector: TARGET_PRICE_PAID,
  stylesheetRules: [
    shopRule(
      TARGET_PRICE_PAID,
      "target-older-card-regular-price",
      "[data-test='@web/Price/PriceAndPromoMinimal/StrikethroughRegPrice']",
      'The "reg $69.99 Sale" under the price of the older card, which Target still draws in its rows of recommendations.',
    ),
    shopRule(
      TARGET_PRICE_PAID,
      "target-product-regular-price",
      "[data-test='product-regular-price']",
      'The product page\'s "reg $69.99".',
    ),
    shopRule(
      TARGET_PRICE_PAID,
      "target-product-offer-type",
      "[data-test='product-offer-type']",
      'The product page\'s "Sale" or "Clearance" under the price.',
    ),
    shopRule(
      TARGET_PRICE_PAID,
      "target-product-savings",
      "[data-test='product-savings-amount']",
      'The product page\'s "save $30.00 (43% off)".',
    ),
  ],
  textRules: [
    {
      name: "target-regular-price",
      candidateSelector: "[data-test='text-quill'] > [data-test='text-quill-insert-1']",
      framingWordsPattern: /^reg$/i,
      reach: "itself-and-next-sibling",
      reason:
        'The " reg " and the struck-through price after it, on a card or the newer product page; Target writes them as plain pieces of the price line.',
    },
    {
      name: "target-sale-word",
      candidateSelector: "[data-test='text-quill']",
      framingWordsPattern: /^(select items on )?(sale|clearance)$/i,
      reach: "itself",
      reason: 'The "Sale" or "Select items on sale" line under a card\'s price.',
    },
    {
      name: "target-money-off-marker",
      candidateSelector: "[data-test='cdui-marker'], [data-test='cdui-marker-v2']",
      framingWordsPattern: /^((\$[\d,.]+|\d+%) off|sale|clearance|deal of the day)$/i,
      reach: "itself",
      reason:
        'The "$30 off" tag beside a price; "Bestseller" and "Highly rated" are the same element, and stay.',
    },
  ],
};

/** Best Buy: the whole savings row, "Save $40" and "Was"/"Comp. Value" together; deal badges. */
const BEST_BUY: ShopFramingRules = {
  pricePaidSelector: BEST_BUY_PRICE_PAID,
  stylesheetRules: [
    shopRule(
      BEST_BUY_PRICE_PAID,
      "bestbuy-savings",
      "[data-testid='price-block-savings']",
      'The row under the price: "Save $40", "Comp. Value: $169.99" or the struck-through "was" price, with the screen reader\'s copy.',
    ),
  ],
  textRules: [
    {
      name: "bestbuy-deal-badge",
      candidateSelector:
        "[data-testid='badge-container'], [data-testid='price-block-badging'], button:has(> [data-testid='price-block-badging-with-modal'])",
      framingWordsPattern: /\b(deals?|sale|clearance|price drop|doorbusters?|\d+% off)\b/i,
      reach: "itself",
      reason:
        'A card\'s "Trending Deal" badge, or the "Last Minute Deal" or "Doorbuster" over a price, with the button that explains it; "Best Selling" and "New" are the same element, and stay.',
    },
  ],
};

/** eBay: "Was", "Previous Price", "Save US $10.46 (10% off)", "10% off" and "NEW LOW PRICE". */
const EBAY: ShopFramingRules = {
  pricePaidSelector: EBAY_PRICE_PAID,
  stylesheetRules: [
    shopRule(
      EBAY_PRICE_PAID,
      "ebay-card-previous-price",
      ".su-item-card__price-accessory:has(.strikethrough)",
      'A search card\'s struck-through "Previous Price".',
    ),
    shopRule(
      EBAY_PRICE_PAID,
      "ebay-older-card-previous-price",
      ":is(.s-item__trending-price, .s-item__discount)",
      "The struck-through price and the share off of the older search card eBay still serves some visitors.",
    ),
    shopRule(
      EBAY_PRICE_PAID,
      "ebay-listing-was-price",
      "[data-testid='x-price-section'] [data-testid='x-additional-info'] > :has(.ux-textspans--STRIKETHROUGH)",
      'A listing\'s "Was US $104.60" and the "ⓘ" that explains it.',
    ),
    shopRule(
      EBAY_PRICE_PAID,
      "ebay-listing-price-details-was-price",
      ".ux-labels-values[class*='x-price-trans']:has(.ux-textspans--STRIKETHROUGH)",
      'The "List price US $84.00 (69% off) -US $58.00" row of a listing\'s price details.',
    ),
    shopRule(
      EBAY_PRICE_PAID,
      "ebay-listing-list-price",
      ".x-price-transparency--discount:has(.ux-textspans--STRIKETHROUGH)",
      'Another listing\'s "List price US $159.00 (53% off)" under the price; "Price details" stays.',
    ),
    shopRule(
      EBAY_PRICE_PAID,
      "ebay-listing-list-price-help",
      ".x-price-transparency--discount + .ux-bubble-help",
      'The "ⓘ" that explains the list price no longer shown.',
    ),
    shopRule(
      EBAY_PRICE_PAID,
      "ebay-deals-original-price",
      ".dne-itemtile-original-price",
      'The "$129.00 | 43% off" of a card on the deals pages, with its screen reader\'s copy.',
    ),
    shopRule(
      EBAY_PRICE_PAID,
      "ebay-category-previous-price",
      ".bsig:has(> .bsig__previousPrice)",
      'The "Was: $1,589.00", or "$500.00 | 58% off", of a card on a category page.',
    ),
    shopRule(
      EBAY_PRICE_PAID,
      "ebay-store-previous-price",
      ".str-item-card__property-additionalPrice:has(.STRIKETHROUGH)",
      "The struck-through price of a card in a seller's store.",
    ),
    shopRule(
      EBAY_PRICE_PAID,
      "ebay-photo-previous-price",
      ".su-media__action ins + del",
      "The struck-through price beside the price paid on a recommendation's photo.",
    ),
    {
      ...shopRule(
        EBAY_PRICE_PAID,
        "ebay-carousel-previous-price",
        "[role='text']:has(> .sh-strikethrough)",
        'The "previous price $129.95 51% off" of a card in a listing\'s carousels.',
      ),
      countsThePage: false,
    },
  ],
  textRules: [
    {
      name: "ebay-listing-savings",
      candidateSelector: "[data-testid='x-price-section'] [data-testid='x-additional-info'] > *",
      framingWordsPattern: /^save (US )?\$[\d,.]+/i,
      reach: "itself",
      reason: 'A listing\'s "Save US $10.46 (10% off)" under the "was" price.',
    },
    {
      name: "ebay-price-details-savings",
      candidateSelector: "[class*='x-price-trans'] .ux-textspans",
      framingWordsPattern: /^you save:? (US )?\$[\d,.]+/i,
      reach: "itself",
      reason: 'The "You save: US $60.08" under the total of a listing\'s price details.',
    },
    {
      name: "ebay-card-signal",
      candidateSelector: "span.signal",
      framingWordsPattern: /(\d+% off|\$[\d,.]+ off|new low price|price drop|\bdeal\b|\bsale\b)/i,
      reach: "itself",
      reason:
        'A card\'s "10% off" or "NEW LOW PRICE"; "Save up to 15% when you buy more" is an offer for buying more, like a coupon, and stays.',
    },
  ],
};

/** Etsy: a card's "original price" line with its share off, a listing's struck price and "% off". */
const ETSY: ShopFramingRules = {
  pricePaidSelector: ETSY_PRICE_PAID,
  stylesheetRules: [
    shopRule(
      ETSY_PRICE_PAID,
      "etsy-card-original-price",
      ".search-collage-promotion-price:has(s)",
      'A card\'s struck-through "Original Price", its screen reader\'s copy and "(20% off)".',
    ),
    shopRule(
      ETSY_PRICE_PAID,
      "etsy-photo-original-price",
      ".listing-card-price-badge .wt-text-strikethrough",
      "The struck-through price beside the price paid on a photo of the home page.",
    ),
    shopRule(
      ETSY_PRICE_PAID,
      "etsy-listing-original-price",
      "[data-buy-box-region='price'] p:has(> .wt-text-strikethrough)",
      "A listing's struck-through \"Original Price\", with its screen reader's copy.",
    ),
    shopRule(
      ETSY_PRICE_PAID,
      "etsy-listing-limited-time",
      ":is(#sale-ending-soon-countdown, #discount-and-countdown-separator)",
      'A listing\'s "Limited time sale" and the dot between it and "30% off".',
    ),
  ],
  textRules: [
    {
      name: "etsy-listing-share-off",
      candidateSelector: "#listing-page-cart p.wt-sem-text-monetary-value",
      framingWordsPattern: /\d+% off/i,
      reach: "itself",
      reason: 'A listing\'s "50% off · Limited time sale" under its price.',
    },
  ],
};

/** The rules of each shop beside Amazon. */
export const OTHER_SHOPS_RULES: Readonly<Record<Exclude<Shop, "amazon">, ShopFramingRules>> = {
  walmart: WALMART,
  target: TARGET,
  bestbuy: BEST_BUY,
  ebay: EBAY,
  etsy: ETSY,
};

/** The stylesheet rule that hides what the content script marked, on every shop. */
export const MARKED_FRAMING_RULE: SaleFramingRule = {
  name: "marked-framing",
  selector: `${WHILE_SWITCHED_ON} [${MARKED_FRAMING_ATTRIBUTE}]`,
  reason: "What a text rule found to be sale framing, marked by the content script.",
  countsThePage: true,
};

/** Return the words of an element, as a shopper reads them: spaces folded, ends trimmed. */
function wordsOf(element: Element): string {
  const words = (element.textContent ?? "").replace(/\s+/g, " ").trim();
  return words;
}

/**
 * Return the elements a shop's text rules find to be sale framing, in a page or part of one. An
 * element that holds the price paid, or is held by it, is never returned.
 *
 * @param root - The page, or an element added to it.
 * @param shopRules - The shop's rules.
 * @returns The elements to mark, each once.
 */
export function textFramingElements(root: ParentNode, shopRules: ShopFramingRules): Element[] {
  const found = new Set<Element>();
  const isThePricePaid = (element: Element): boolean =>
    element.matches(shopRules.pricePaidSelector) ||
    element.querySelector(shopRules.pricePaidSelector) !== null;
  for (const rule of shopRules.textRules) {
    const rootMatches =
      root instanceof Element && root.matches(rule.candidateSelector) ? [root] : [];
    const candidates = [
      ...rootMatches,
      ...Array.from(root.querySelectorAll(rule.candidateSelector)),
    ];
    for (const candidate of candidates) {
      if (!rule.framingWordsPattern.test(wordsOf(candidate))) {
        continue;
      }
      const reached =
        rule.reach === "itself-and-next-sibling"
          ? [candidate, candidate.nextElementSibling]
          : [candidate];
      for (const element of reached) {
        if (element !== null && !isThePricePaid(element)) {
          found.add(element);
        }
      }
    }
  }
  return Array.from(found);
}
