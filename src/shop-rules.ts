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

/**
 * Return the rules a shop's stylesheet is written from. Every shop but Amazon also hides what the
 * content script marked; Amazon has no text rules, so nothing is ever marked there.
 *
 * @param shop - The shop.
 * @returns Its stylesheet's rules, in order.
 */
export function stylesheetRulesForShop(shop: Shop): readonly SaleFramingRule[] {
  if (shop === "amazon") {
    return SALE_FRAMING_RULES;
  }
  const shopRules = [...OTHER_SHOPS_RULES[shop].stylesheetRules, MARKED_FRAMING_RULE];
  return shopRules;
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
