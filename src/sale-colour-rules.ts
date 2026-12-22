/**
 * The colour of a sale: Target prints a reduced price in red, Walmart and Etsy in green, and every
 * other price in their ink, so with the "was" price gone the colour alone still says "sale". These
 * rules print a reduced price in the shop's own ink, like any price. They hide nothing, so they are
 * kept apart from the rules that do (`other-shops-rules.ts`), and they do not count a page.
 *
 * Read from the shops' own pages on 2026-12-22 (Etsy's on 2026-12-18). Amazon, Best Buy and eBay
 * print a reduced price in the ink of any other.
 *
 * The ink is set as the text's fill, not its `color`: Target's own `color` is `!important` inside a
 * cascade layer, which beats any stylesheet outside it, and Walmart fades `color` in.
 */
import { SWITCHED_OFF_ATTRIBUTE } from "./sale-framing-rules.ts";
import type { Shop } from "./shops.ts";

/** One rule: a reduced price in the sale's colour, and the ink it is printed in instead. */
export interface SaleColourRule {
  readonly name: string;
  readonly selector: string;
  /** A CSS colour: what the shop prints an unreduced price in, in the same place. */
  readonly ink: string;
  readonly reason: string;
}

/** The rules of each shop that has a colour for a sale. */
export const SALE_COLOUR_RULES: Readonly<Partial<Record<Shop, readonly SaleColourRule[]>>> = {
  walmart: [
    {
      name: "walmart-card-price-colour",
      selector:
        ":is([data-testid='ugpp-reduced-price'] .green, [data-test-id='gpt-main-price-display'].green)",
      ink: "#000",
      reason: "The green price of a search card, sponsored or not.",
    },
    {
      name: "walmart-product-price-colour",
      selector: ":is([data-testid='price-wrap'], [data-testid^='variant-tile-price-text'].green)",
      ink: "#2e2f32",
      reason: "The green price of a product page, and of its colour and size choices.",
    },
  ],
  target: [
    {
      name: "target-price-colour",
      selector:
        ":is([data-test='container-cdui-item-wrapper'], [data-test='price-cdui']) [data-test='text-quill-insert-0'][style*='--color-text-brand']",
      ink: "var(--color-text-base, #333)",
      reason: "The red price of a card and of the newer product page.",
    },
    {
      name: "target-older-price-colour",
      selector: "[data-test^='@web/Price/Price'] .h-text-red",
      ink: "var(--color-text-base, #333)",
      reason: "The red price of the older card and product page.",
    },
  ],
  etsy: [
    {
      name: "etsy-card-price-colour",
      selector: ".lc-price.wt-text-slime",
      ink: "#222",
      reason: "The green sale price of a card.",
    },
  ],
};

/**
 * Write the lines of a shop's stylesheet that print its reduced prices in ink.
 *
 * @param shop - The shop.
 * @returns The stylesheet's text; empty for a shop with no colour for a sale.
 */
export function saleColourStylesheetText(shop: Shop): string {
  const ruleLines = (SALE_COLOUR_RULES[shop] ?? []).map(
    (rule) =>
      `/* ${rule.name} */\nhtml:not([${SWITCHED_OFF_ATTRIBUTE}]) ${rule.selector} { -webkit-text-fill-color: ${rule.ink} !important; }\n`,
  );
  return ruleLines.join("");
}
