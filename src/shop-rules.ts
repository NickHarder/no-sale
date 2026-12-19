/**
 * Each shop's rules in one place: the stylesheet the build writes for it, the file the manifest
 * names, and the text rules the content script reads. Amazon's rules are `SALE_FRAMING_RULES`, as
 * they always were; the other shops' are in `other-shops-rules.ts`.
 */
import {
  MARKED_FRAMING_RULE,
  OTHER_SHOPS_RULES,
  type TextFramingRule,
} from "./other-shops-rules.ts";
import { SALE_FRAMING_RULES, type SaleFramingRule } from "./sale-framing-rules.ts";
import type { Shop } from "./shops.ts";
import { LOW_STOCK_RULE, URGENCY_RULE } from "./urgency-rules.ts";

/**
 * Return the rules a shop's stylesheet is written from. Every shop hides the pressure lines the
 * content script marked (`urgency-rules.ts`); every shop but Amazon also hides the sale framing its
 * text rules marked.
 *
 * @param shop - The shop.
 * @returns Its stylesheet's rules, in order.
 */
export function stylesheetRulesForShop(shop: Shop): readonly SaleFramingRule[] {
  if (shop === "amazon") {
    const amazonRules = [...SALE_FRAMING_RULES, URGENCY_RULE, LOW_STOCK_RULE];
    return amazonRules;
  }
  const shopRules = [
    ...OTHER_SHOPS_RULES[shop].stylesheetRules,
    MARKED_FRAMING_RULE,
    URGENCY_RULE,
    LOW_STOCK_RULE,
  ];
  return shopRules;
}

/** Amazon's price paid: the product page's, and a card's (never a struck-through one). */
const AMAZON_PRICE_PAID = ".priceToPay, .a-price:not(.a-text-price)";

/**
 * Return the selector of a shop's price paid, which no rule ever hides.
 *
 * @param shop - The shop.
 * @returns Its price paid's selector.
 */
export function pricePaidSelectorForShop(shop: Shop): string {
  const selector =
    shop === "amazon" ? AMAZON_PRICE_PAID : OTHER_SHOPS_RULES[shop].pricePaidSelector;
  return selector;
}

/**
 * Return a shop's text rules: none for Amazon, whose markup names all its framing.
 *
 * @param shop - The shop.
 * @returns Its text rules.
 */
export function textRulesForShop(shop: Shop): readonly TextFramingRule[] {
  const textRules = shop === "amazon" ? [] : OTHER_SHOPS_RULES[shop].textRules;
  return textRules;
}

/**
 * The file of `dist/` a shop's stylesheet is written to. Amazon's keeps the name it has always had.
 *
 * @param shop - The shop.
 * @returns The file name the manifest's content script for the shop lists.
 */
export function stylesheetFileName(shop: Shop): string {
  const fileName = shop === "amazon" ? "sale-framing.css" : `sale-framing-${shop}.css`;
  return fileName;
}
