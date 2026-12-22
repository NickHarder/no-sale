/**
 * Other offers: on an Amazon product page, say when another seller has the same item new for less
 * than the default ("Add to Cart") seller. Amazon picks that default, and it is not always the
 * cheapest offer on the page (the suite's research, idea 11).
 *
 * It reads only what the page already shows: the price paid in the first price block, and Amazon's
 * own "Other sellers on Amazon" box, whose link reads "New (5) from $54.59 & FREE Shipping." It
 * makes no request, so nothing leaves the browser (the audit's SEC-04). It reads only an offer
 * marked "New": a "New & Used" line may name a used item's price, and comparing that with a new
 * one would mislead. A shipping charge the box names ("+ $5.99 shipping") is added to the other
 * offer before comparing; the default offer's delivery is not on the page in a form to read, so
 * the line says so only when the other offer ships free.
 *
 * The line is No Sale's only words on a shop's page: one sentence under the price, in the page's
 * own type, starting "No Sale:" so it is never mistaken for Amazon's, with a link that opens
 * Amazon's own list of offers. It goes when the switch is off.
 */

import { SHOP_HOSTS } from "./shops.ts";

/** The id of the line No Sale puts under the price. */
export const OTHER_OFFER_LINE_ID = "no-sale-other-offer";

/** The first price block of a product page, whose price paid is the default offer's. */
const PRICE_BLOCK_SELECTOR = "#corePriceDisplay_desktop_feature_div";

/** The default offer's price paid inside the price block. */
const PRICE_PAID_SELECTOR = `${PRICE_BLOCK_SELECTOR} .priceToPay`;

/** Amazon's link to the other offers, in its "Other sellers on Amazon" box. */
const OTHER_OFFERS_LINK_SELECTOR = "#aod-ingress-link";

/** The words before the price on the link when every offer it counts is new: "New (5) from". */
const NEW_OFFERS_ONLY_PATTERN = /^New \(\d+\) from$/;

/** A shipping charge the link names: "+ $5.99 shipping". */
const SHIPPING_CHARGE_PATTERN = /\+\s*\$([\d,]+(?:\.\d{2})?)\s*shipping/i;

/** Free shipping, as the link says it. */
const FREE_SHIPPING_PATTERN = /free shipping/i;

/** The least gap, in cents, worth a line: below it, rounding and tax swamp the saving. */
export const LEAST_GAP_CENTS = 50;

/** The least gap as a share of the default price: a dollar off a $900 TV is not worth a line. */
export const LEAST_GAP_SHARE = 0.01;

/** What the page says of the other offers, read into numbers. */
export interface OtherOffer {
  readonly defaultPriceCents: number;
  readonly otherPriceCents: number;
  readonly shippingCents: number;
  readonly shipsFree: boolean;
  readonly offersAddress: string;
}

/**
 * Read a price written as Amazon writes one ("$1,054.59", "$19.") into whole cents.
 *
 * @param priceText - The price's words.
 * @returns The price in cents, or null when the words are not a price.
 */
export function centsOfPriceText(priceText: string): number | null {
  const matched = /\$\s*([\d,]+)(?:\.(\d{1,2}))?/.exec(priceText);
  if (matched === null || matched[1] === undefined) {
    return null;
  }
  const wholeDollars = Number(matched[1].replaceAll(",", ""));
  const centsPart = Number((matched[2] ?? "0").padEnd(2, "0"));
  const priceCents = wholeDollars * 100 + centsPart;
  return Number.isSafeInteger(priceCents) ? priceCents : null;
}

/** Read an Amazon `.a-price`: its screen reader's copy when filled, else its whole and fraction. */
function centsOfAmazonPrice(priceElement: Element): number | null {
  const spokenText = priceElement.querySelector(".a-offscreen")?.textContent?.trim() ?? "";
  if (spokenText !== "") {
    return centsOfPriceText(spokenText);
  }
  const wholeText = priceElement.querySelector(".a-price-whole")?.textContent ?? "";
  const fractionText = priceElement.querySelector(".a-price-fraction")?.textContent ?? "";
  const shownText = `$${wholeText.replace(/[^\d,]/g, "")}.${fractionText.replace(/\D/g, "")}`;
  return centsOfPriceText(shownText);
}

/**
 * Return the address of Amazon's list of offers, when it is one: the page writes it, so an address
 * that would run a script or leave Amazon is not put in No Sale's own line.
 */
function offersAddressOf(offersLink: Element): string | null {
  try {
    const address = new URL(offersLink.getAttribute("href") ?? "", `https://${SHOP_HOSTS.amazon}/`);
    return address.origin === `https://${SHOP_HOSTS.amazon}` ? address.href : null;
  } catch {
    return null;
  }
}

/**
 * Read the default offer's price and the cheapest other new offer from a product page.
 *
 * @param page - The product page.
 * @returns What the page says, or null when it shows no new offer from other sellers, or either
 *   price cannot be read (fail open: no line).
 */
export function otherOfferOf(page: ParentNode): OtherOffer | null {
  const pricePaidElement = page.querySelector(PRICE_PAID_SELECTOR);
  const offersLink = page.querySelector<HTMLAnchorElement>(OTHER_OFFERS_LINK_SELECTOR);
  if (pricePaidElement === null || offersLink === null) {
    return null;
  }
  const otherPriceElement = offersLink.querySelector(".a-price");
  const leadingWords = Array.from(offersLink.querySelectorAll(":scope > span"))
    .map((piece) => (piece.textContent ?? "").replace(/\s+/g, " ").trim())
    .find((words) => words !== "");
  if (otherPriceElement === null || !NEW_OFFERS_ONLY_PATTERN.test(leadingWords ?? "")) {
    return null;
  }
  const defaultPriceCents = centsOfAmazonPrice(pricePaidElement);
  const otherPriceCents = centsOfAmazonPrice(otherPriceElement);
  const offersAddress = offersAddressOf(offersLink);
  if (defaultPriceCents === null || otherPriceCents === null || offersAddress === null) {
    return null;
  }
  const linkWords = (offersLink.textContent ?? "").replace(/\s+/g, " ");
  const shippingMatch = SHIPPING_CHARGE_PATTERN.exec(linkWords);
  const shippingCents =
    shippingMatch?.[1] === undefined ? 0 : (centsOfPriceText(`$${shippingMatch[1]}`) ?? 0);
  const otherOffer: OtherOffer = {
    defaultPriceCents,
    otherPriceCents,
    shippingCents,
    shipsFree: FREE_SHIPPING_PATTERN.test(linkWords),
    offersAddress,
  };
  return otherOffer;
}

/**
 * Say how much less the other offer costs, shipping included, when the gap is worth a line.
 *
 * @param otherOffer - What the page says.
 * @returns The gap in cents, or null when the other offer is not cheaper by enough.
 */
export function cheaperByCents(otherOffer: OtherOffer): number | null {
  const otherTotalCents = otherOffer.otherPriceCents + otherOffer.shippingCents;
  const gapCents = otherOffer.defaultPriceCents - otherTotalCents;
  const isWorthALine =
    gapCents >= LEAST_GAP_CENTS && gapCents >= otherOffer.defaultPriceCents * LEAST_GAP_SHARE;
  return isWorthALine ? gapCents : null;
}

/**
 * Write cents as a shopper reads dollars: "$4.10", "$1,204.00".
 *
 * @param amountCents - The amount.
 * @returns The amount in dollars.
 */
export function dollarsText(amountCents: number): string {
  const dollarsAndCents = (amountCents / 100).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `$${dollarsAndCents}`;
}

/**
 * The sentence of the line, before its link.
 *
 * @param otherOffer - What the page says.
 * @param gapCents - How much less the other offer costs.
 * @returns "Another seller has this new for $4.10 less, with free shipping."
 */
export function otherOfferSentence(otherOffer: OtherOffer, gapCents: number): string {
  const shippingWords =
    otherOffer.shippingCents > 0
      ? ", shipping included"
      : otherOffer.shipsFree
        ? ", with free shipping"
        : "";
  return `Another seller has this new for ${dollarsText(gapCents)} less${shippingWords}.`;
}

/**
 * Put the line under the price block, change it, or take it away, as the page now says. Called
 * once the page is parsed and again whenever the page changes (a size or colour picked redraws
 * the price and the offers), and with `isOn` false when the switch is turned off.
 *
 * @param page - The product page.
 * @param isOn - Whether No Sale is on for Amazon.
 */
export function drawOtherOfferLine(page: Document, isOn: boolean): void {
  const existingLine = page.getElementById(OTHER_OFFER_LINE_ID);
  const otherOffer = isOn ? otherOfferOf(page) : null;
  const gapCents = otherOffer === null ? null : cheaperByCents(otherOffer);
  const priceBlock = page.querySelector(PRICE_BLOCK_SELECTOR);
  if (otherOffer === null || gapCents === null || priceBlock === null) {
    existingLine?.remove();
    return;
  }
  const sentence = otherOfferSentence(otherOffer, gapCents);
  if (
    existingLine?.dataset.sentence === sentence &&
    existingLine.previousElementSibling === priceBlock
  ) {
    return;
  }
  existingLine?.remove();
  const line = page.createElement("p");
  line.id = OTHER_OFFER_LINE_ID;
  line.dataset.sentence = sentence;
  line.style.cssText = "margin:4px 0 8px;font-size:14px;line-height:20px;color:inherit;";
  const brand = page.createElement("strong");
  brand.textContent = "No Sale: ";
  const link = page.createElement("a");
  link.href = otherOffer.offersAddress;
  link.textContent = "See offers";
  link.className = "a-link-normal";
  link.addEventListener("click", (event) => {
    // Amazon's own link opens its offers panel in place; the address is the fallback.
    const amazonLink = page.querySelector<HTMLElement>(OTHER_OFFERS_LINK_SELECTOR);
    if (amazonLink !== null) {
      event.preventDefault();
      amazonLink.click();
    }
  });
  line.append(brand, `${sentence} `, link);
  priceBlock.after(line);
}
