/**
 * The rules that say what of Amazon's sale framing No Sale hides: the one source of truth.
 *
 * The build writes the stylesheet the manifest lists from these rules, so Chrome hides the framing
 * before the page is first drawn (the audit's PERF-01 and ARCH-04); the content script asks the
 * same rules whether a page had any framing, to count it; the tests hold the rules against saved
 * pages. Every rule ends with a guard, `:not(:has(.priceToPay))`, so it can never hide an element
 * that holds the price paid, and the rules of the price block apply only to a block whose price
 * paid is there: a block Amazon has changed is left as it was, its framing showing (fail open).
 * Every rule also starts with `html:not([data-no-sale-off])`, so the switch turns them all off: the
 * content script puts that mark on the page only when the shopper has switched No Sale off.
 * The carousels' rules hide other products' savings but do not make a page a sale page: the count
 * asks only the rules of the page's own sale (NS-01).
 */

/** The mark the content script puts on a shop's page, and only while No Sale is switched off. */
export const SWITCHED_OFF_ATTRIBUTE = "data-no-sale-off";

/** The start of every rule: the page carries no switched-off mark. */
const WHILE_SWITCHED_ON = `html:not([${SWITCHED_OFF_ATTRIBUTE}])`;

/**
 * One rule: a selector of sale framing to hide, why it is there, and whether a match makes the page
 * a sale page the count counts (NS-01): true for the page's own sale, false for the carousels,
 * whose cards are other products.
 */
export interface SaleFramingRule {
  readonly name: string;
  readonly selector: string;
  readonly reason: string;
  readonly countsThePage: boolean;
}

/** The guard every rule ends with: never an element that holds the price paid. */
const NEVER_THE_PRICE_PAID = ":not(:has(.priceToPay))";

/** A price block of a product page whose price paid is there; a page may hold several (ARCH-02). */
const RECOGNISED_PRICE_BLOCK = `${WHILE_SWITCHED_ON} #corePriceDisplay_desktop_feature_div:has(.priceToPay)`;

/** The size, colour and style choices: Amazon's older picker and its newer inline one. */
const SIZE_AND_COLOUR_CHOICES = `${WHILE_SWITCHED_ON} :is(#twister, #twister-plus-inline-twister)`;

/**
 * A search page's list of results: its cards and the sponsored carousels among them (DV-09); cards
 * added as the page scrolls match it too. A category page's grid (`#dossier-asin-grid`) is made of
 * the same cards (the zero-context review's "Next" list).
 */
const SEARCH_RESULTS = `${WHILE_SWITCHED_ON} :is(.s-main-slot, #dossier-asin-grid)`;

/**
 * Every carousel of a product page, sponsored or not: similar items, sponsored products, bundles,
 * comparisons (DV-09); and the browsing-history carousel at the foot of nearly every page (`#rhf`),
 * made of the same cards (the zero-context review's "Next" list).
 */
const ANY_CAROUSEL = `${WHILE_SWITCHED_ON} :is([id^='sims-'], #rhf)`;

/**
 * A card of the deals page, in its grid or in one of its "spotlight" rows: neither uses the search
 * cards' markup (read live on 2026-12-22).
 */
const DEALS_PAGE_CARD = `${WHILE_SWITCHED_ON} :is([data-testid='product-card'], .dcl-product-detail)`;

/** A card's price paid, which a card rule must never hold. */
const NEVER_A_CARD_PRICE_PAID = ":not(:has(.a-price:not(.a-text-price)))";

/** A struck-through price, as Amazon marks one. */
const STRUCK_THROUGH_PRICE = ".a-text-price[data-a-strike='true']";

/** A struck-through price in a carousel: marked as above, or a plain struck-through span. */
const CAROUSEL_STRUCK_THROUGH_PRICE = `:is(${STRUCK_THROUGH_PRICE}, .a-text-strike)`;

/**
 * A row that a screen reader's copy of a "was" price sits just before: Amazon writes the copy's
 * text into the row's `aria-hidden`, which tells the row on its own. The rules ask no more of it:
 * happy-dom, the unit tests' DOM, reads `:has(+ a > b)` as `:has(+ a)`, and Chromium and happy-dom
 * must read every rule alike.
 */
const SPOKEN_COPY_ROW =
  ":is([aria-hidden^='List'], [aria-hidden^='Typical'], [aria-hidden^='Was'], [aria-hidden^='New'])";

/** The rules, in the order the stylesheet writes them. */
export const SALE_FRAMING_RULES: readonly SaleFramingRule[] = [
  {
    name: "was-price",
    selector: `${RECOGNISED_PRICE_BLOCK} .basisPrice${NEVER_THE_PRICE_PAID}`,
    reason:
      'The "List Price", "Typical price" or "New Condition Price" beside the price paid, its struck-through price with it (ARCH-01).',
    countsThePage: true,
  },
  {
    name: "was-price-explainer",
    selector: `${RECOGNISED_PRICE_BLOCK} .basisPriceLegalMessage${NEVER_THE_PRICE_PAID}`,
    reason:
      'The "ⓘ" beside the "was" price, "Learn more about Amazon pricing and savings", which explains a price no longer shown; left alone, it hangs under the price paid.',
    countsThePage: true,
  },
  {
    name: "was-price-row",
    selector: `${RECOGNISED_PRICE_BLOCK} .apex-basisprice-feature${NEVER_THE_PRICE_PAID}`,
    reason:
      'The whole row of the "was" price: its label, its struck-through price, the "ⓘ" and the screen reader\'s copy ("List Price: $219.99"), so no empty line is left under the price paid (the wireframes\' accessibility floor).',
    countsThePage: true,
  },
  {
    name: "was-price-spoken",
    selector: `${RECOGNISED_PRICE_BLOCK} .apex-basisprice-offscreen-label${NEVER_THE_PRICE_PAID}`,
    reason:
      'The screen reader\'s copy of the "was" price ("List Price: $219.99"), which sits beside the visible one, not inside it: a screen reader must not say it either (the wireframes\' accessibility floor).',
    countsThePage: true,
  },
  {
    name: "share-saved",
    selector: `${RECOGNISED_PRICE_BLOCK} .savingsPercentage${NEVER_THE_PRICE_PAID}`,
    reason: 'The "-40%" before the price paid (ARCH-01).',
    countsThePage: true,
  },
  {
    name: "struck-price-in-choices",
    selector: `${SIZE_AND_COLOUR_CHOICES} ${STRUCK_THROUGH_PRICE}${NEVER_THE_PRICE_PAID}`,
    reason:
      "The struck-through price under each size, colour or style, in either picker (ARCH-02).",
    countsThePage: true,
  },
  {
    name: "deal-badge",
    selector: `${WHILE_SWITCHED_ON} #ppd .dealBadge[data-csa-c-owner='DealsX']${NEVER_THE_PRICE_PAID}`,
    reason:
      'A deal badge ("Limited time deal", "Holiday deal") and the countdown it holds, as Amazon\'s deals system marks it; Amazon\'s Choice and best-seller badges are not marked so, and stay (DQ-04).',
    countsThePage: true,
  },
  {
    name: "carousel-was-price-row",
    selector: `${ANY_CAROUSEL} :is(div, span):has(> ${CAROUSEL_STRUCK_THROUGH_PRICE})${NEVER_THE_PRICE_PAID}${NEVER_A_CARD_PRICE_PAID}`,
    reason:
      'The row of a carousel card, sponsored or not, that holds a struck-through price and its label ("List:", "Typical:"), unless the row also holds the price paid (ARCH-07, DV-03, DV-09).',
    countsThePage: false,
  },
  {
    name: "carousel-struck-price",
    selector: `${ANY_CAROUSEL} ${CAROUSEL_STRUCK_THROUGH_PRICE}${NEVER_THE_PRICE_PAID}`,
    reason:
      "A carousel card's struck-through price, wherever its row also holds the price paid (ARCH-07, DV-09).",
    countsThePage: false,
  },
  {
    name: "carousel-share-saved",
    selector: `${ANY_CAROUSEL} [class*='apex-savings-percent']${NEVER_THE_PRICE_PAID}${NEVER_A_CARD_PRICE_PAID}`,
    reason:
      'A carousel card\'s "-30%", sponsored or not; its class carries a hash in the similar-items carousels, so the rule matches the part that does not change (DV-09).',
    countsThePage: false,
  },
  {
    name: "carousel-share-saved-link",
    selector: `${ANY_CAROUSEL} a:has(> [class*='apex-savings-percent'])${NEVER_THE_PRICE_PAID}${NEVER_A_CARD_PRICE_PAID}`,
    reason:
      'The link a similar-items card wraps around its "-30%" alone: left, it is a tab stop with no name (the wireframes\' accessibility floor).',
    countsThePage: false,
  },
  {
    name: "carousel-share-saved-space",
    selector: `${ANY_CAROUSEL} [class*='apex-savings-percent'] + .a-letter-space${NEVER_THE_PRICE_PAID}`,
    reason:
      "The space after a carousel card's \"-30%\", which would push the price paid in from the card's edge.",
    countsThePage: false,
  },
  {
    name: "carousel-was-price-link",
    selector: `${ANY_CAROUSEL} a:has(.a-text-strike):not(:has(img))${NEVER_THE_PRICE_PAID}${NEVER_A_CARD_PRICE_PAID}`,
    reason:
      'The link a similar-items card wraps around its "List:" row alone, never one around a picture, as a title link is: left, it is a tab stop with no name (the wireframes\' accessibility floor).',
    countsThePage: false,
  },
  {
    name: "carousel-was-price-spoken",
    selector: `${ANY_CAROUSEL} .a-offscreen:has(+ ${SPOKEN_COPY_ROW})${NEVER_THE_PRICE_PAID}${NEVER_A_CARD_PRICE_PAID}`,
    reason:
      "The screen reader's copy of a sponsored card's \"List:\" price, beside the row it copies (the wireframes' accessibility floor, DV-09).",
    countsThePage: false,
  },
  {
    name: "carousel-deal-badge",
    selector: `${ANY_CAROUSEL} :is([id$='_dealsXbadge-badge'], [class*='savingsRioCompliantBadgeWrapper'])${NEVER_THE_PRICE_PAID}${NEVER_A_CARD_PRICE_PAID}`,
    reason:
      'A carousel card\'s deal badge ("Limited time deal", "Holiday deal"), sponsored or not: the sponsored carousels mark it by an id ending "_dealsXbadge-badge", the similar-items carousels by a class with a hash in it (DV-09).',
    countsThePage: false,
  },
  {
    name: "carousel-deal-badge-link",
    selector: `${ANY_CAROUSEL} a:has(> [id$='_dealsXbadge-badge'])${NEVER_THE_PRICE_PAID}${NEVER_A_CARD_PRICE_PAID}`,
    reason:
      "The link a sponsored card wraps around its deal badge alone: left, it is a tab stop with no name (the wireframes' accessibility floor, DV-09).",
    countsThePage: false,
  },
  {
    name: "card-was-price-row",
    selector: `${SEARCH_RESULTS} :is(div, span):has(> ${STRUCK_THROUGH_PRICE})${NEVER_THE_PRICE_PAID}${NEVER_A_CARD_PRICE_PAID}`,
    reason:
      'The row of a search card, or of a card in a sponsored carousel among the results, that holds a struck-through price and its label ("List:", "Typical:"), unless the row also holds the price paid (UC-03, DV-09).',
    countsThePage: true,
  },
  {
    name: "card-was-price-spoken",
    selector: `${SEARCH_RESULTS} .a-offscreen:has(+ ${SPOKEN_COPY_ROW})${NEVER_THE_PRICE_PAID}${NEVER_A_CARD_PRICE_PAID}`,
    reason:
      "The screen reader's copy of a search card's \"List:\" price, beside the row it copies (the wireframes' accessibility floor).",
    countsThePage: true,
  },
  {
    name: "card-struck-price",
    selector: `${SEARCH_RESULTS} ${STRUCK_THROUGH_PRICE}${NEVER_THE_PRICE_PAID}`,
    reason:
      "A search card's struck-through price, wherever its row also holds the price paid (UC-03, DV-09).",
    countsThePage: true,
  },
  {
    name: "card-deal-badge",
    selector: `${SEARCH_RESULTS} .a-badge[data-a-badge-type='deal']${NEVER_THE_PRICE_PAID}`,
    reason:
      'A search card\'s deal badge ("Holiday deal", "Deal selling fast"), sponsored or not; "Overall Pick" is a status badge and stays (DQ-04, DV-09).',
    countsThePage: true,
  },
  {
    name: "deals-page-was-price",
    selector: `${DEALS_PAGE_CARD} div:has(> ${STRUCK_THROUGH_PRICE})${NEVER_THE_PRICE_PAID}${NEVER_A_CARD_PRICE_PAID}`,
    reason: 'The "List: $129.99" or "Typical: $24.99" row of a card on the deals page.',
    countsThePage: true,
  },
  {
    name: "deals-page-badge",
    selector: `${DEALS_PAGE_CARD} [data-component='dui-badge']${NEVER_THE_PRICE_PAID}${NEVER_A_CARD_PRICE_PAID}`,
    reason:
      'The "54% off" and "Limited time deal", or "Ends in 02:11:12", of a card on the deals page.',
    countsThePage: true,
  },
  {
    name: "product-summary",
    selector: `${WHILE_SWITCHED_ON} :is(#pqv-price-list-price, #pqv-price-deal-end-time)${NEVER_THE_PRICE_PAID}`,
    reason:
      'The "List Price" and "Deal ends" of the product summary that Shift+Alt+D, or a link for screen readers, opens.',
    countsThePage: true,
  },
  {
    name: "card-deal-badge-link",
    selector: `${SEARCH_RESULTS} a:has(.a-badge[data-a-badge-type='deal']):not(:has(img))${NEVER_THE_PRICE_PAID}${NEVER_A_CARD_PRICE_PAID}`,
    reason:
      "The link a search card wraps around its deal badge alone, never one around a picture: left, it is a tab stop with no name (the wireframes' accessibility floor).",
    countsThePage: true,
  },
];

/**
 * Write the stylesheet that hides what the rules match, one rule a line, so a selector Chrome
 * cannot read drops only its own line.
 *
 * @param rules - The rules to write, in order.
 * @returns The stylesheet's text.
 */
export function stylesheetText(rules: readonly SaleFramingRule[]): string {
  const ruleLines = rules.map(
    (rule) => `/* ${rule.name} */\n${rule.selector} { display: none !important; }`,
  );
  const stylesheet = `/* No Sale: the sale framing it hides, written from src/sale-framing-rules.ts and src/other-shops-rules.ts. */\n${ruleLines.join("\n")}\n`;
  return stylesheet;
}

/**
 * Say whether a rule of the page's own sale matches: the content script's one question, for the
 * count. The carousels' rules are not asked, so a product with no sale of its own is not counted
 * for the savings of the other products beside it (NS-01).
 *
 * @param document - The page, or any part of it.
 * @param rules - The rules of the page's shop; Amazon's by default.
 * @returns True when the page shows sale framing of its own that the stylesheet hides.
 */
export function pageHasSaleFraming(
  document: ParentNode,
  rules: readonly SaleFramingRule[] = SALE_FRAMING_RULES,
): boolean {
  const hasFraming = rules
    .filter((rule) => rule.countsThePage)
    .some((rule) => document.querySelector(rule.selector) !== null);
  return hasFraming;
}
