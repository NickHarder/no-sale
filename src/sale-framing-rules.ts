/**
 * The rules that say what of Amazon's sale framing No Sale hides: the one source of truth.
 *
 * The build writes the stylesheet the manifest lists from these rules, so Chrome hides the framing
 * before the page is first drawn (the audit's PERF-01 and ARCH-04); the content script asks the
 * same rules whether a page had any framing, to count it; the tests hold the rules against saved
 * pages. Every rule ends with a guard, `:not(:has(.priceToPay))`, so it can never hide an element
 * that holds the price paid, and the rules of the price block apply only to a block whose price
 * paid is there: a block Amazon has changed is left as it was, its framing showing (fail open).
 */

/** One rule: a selector of sale framing to hide, and why it is there. */
export interface SaleFramingRule {
  readonly name: string;
  readonly selector: string;
  readonly reason: string;
}

/** The guard every rule ends with: never an element that holds the price paid. */
const NEVER_THE_PRICE_PAID = ":not(:has(.priceToPay))";

/** A price block of a product page whose price paid is there; a page may hold several (ARCH-02). */
const RECOGNISED_PRICE_BLOCK = "#corePriceDisplay_desktop_feature_div:has(.priceToPay)";

/** The size, colour and style choices: Amazon's older picker and its newer inline one. */
const SIZE_AND_COLOUR_CHOICES = ":is(#twister, #twister-plus-inline-twister)";

/** A struck-through price, as Amazon marks one. */
const STRUCK_THROUGH_PRICE = ".a-text-price[data-a-strike='true']";

/** The rules, in the order the stylesheet writes them. */
export const SALE_FRAMING_RULES: readonly SaleFramingRule[] = [
  {
    name: "was-price",
    selector: `${RECOGNISED_PRICE_BLOCK} .basisPrice${NEVER_THE_PRICE_PAID}`,
    reason:
      'The "List Price", "Typical price" or "New Condition Price" beside the price paid, its struck-through price with it (ARCH-01).',
  },
  {
    name: "share-saved",
    selector: `${RECOGNISED_PRICE_BLOCK} .savingsPercentage${NEVER_THE_PRICE_PAID}`,
    reason: 'The "-40%" before the price paid (ARCH-01).',
  },
  {
    name: "struck-price-in-choices",
    selector: `${SIZE_AND_COLOUR_CHOICES} ${STRUCK_THROUGH_PRICE}${NEVER_THE_PRICE_PAID}`,
    reason:
      "The struck-through price under each size, colour or style, in either picker (ARCH-02).",
  },
  {
    name: "struck-price-in-carousels",
    selector: `[id^='sims-simsContainer_feature_div'] ${STRUCK_THROUGH_PRICE}${NEVER_THE_PRICE_PAID}`,
    reason:
      "The struck-through price of each card in the similar-items carousels (ARCH-07, DV-03).",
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
  const stylesheet = `/* No Sale: the sale framing it hides, written from src/sale-framing-rules.ts. */\n${ruleLines.join("\n")}\n`;
  return stylesheet;
}

/**
 * Say whether any rule matches on the page: the content script's one question, for the count.
 *
 * @param document - The page, or any part of it.
 * @returns True when the page shows sale framing that the stylesheet hides.
 */
export function pageHasSaleFraming(document: ParentNode): boolean {
  const hasFraming = SALE_FRAMING_RULES.some(
    (rule) => document.querySelector(rule.selector) !== null,
  );
  return hasFraming;
}
