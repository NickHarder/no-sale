// @vitest-environment happy-dom
/**
 * Other offers (`src/other-offers.ts`): the line under an Amazon price that says another seller
 * has the same item new for less. Held against the saved pages, whose "Other sellers on Amazon"
 * boxes read "New (2) from $199.99" (dearer than the price paid) or "New & Used (2) from $54.59"
 * (may be used), and against those pages with the box's price changed in memory.
 *
 * - No line when the other offer is dearer, is "New & Used", or the box is missing (fail open).
 * - A line when a new offer is cheaper by at least 50 cents and 1%, shipping counted.
 * - The line sits right after the price block, says "No Sale:", and links to Amazon's offers.
 * - The line goes when the switch is off, and is drawn once however often the page changes.
 * - The price paid is never changed.
 */
import { describe, expect, it } from "vitest";

import {
  centsOfPriceText,
  cheaperByCents,
  drawOtherOfferLine,
  OTHER_OFFER_LINE_ID,
  otherOfferOf,
} from "../src/other-offers.ts";
import { savedPageDocument, savedPages } from "./saved-pages.ts";

/** The saved page whose box reads "New (2) from $199.99", above its price paid of $19.xx. */
const NEW_ONLY_PAGE = "implausible-typical-price.html";

/** The saved page whose box reads "New & Used (2) from $54.59", below its price paid. */
const NEW_AND_USED_PAGE = "two-price-blocks.html";

/** Load a saved page by its file name. */
function savedPage(fileName: string): Document {
  const entry = savedPages().find((page) => page.fileName === fileName);
  expect(entry, fileName).toBeDefined();
  return savedPageDocument(entry as NonNullable<typeof entry>);
}

/** Set the price of the box's link, as Amazon would write another seller's price. */
function setOtherPrice(
  page: Document,
  priceText: string,
  trailingWords = "& FREE Shipping.",
): void {
  const link = page.getElementById("aod-ingress-link") as HTMLElement;
  const spoken = link.querySelector(".a-price .a-offscreen") as HTMLElement;
  spoken.textContent = priceText;
  const pieces = Array.from(link.querySelectorAll(":scope > span"));
  const lastPiece = pieces[pieces.length - 1] as HTMLElement;
  lastPiece.textContent = trailingWords;
}

/** The price paid's words, to show it is untouched. */
function pricePaidWords(page: Document): string {
  return page.querySelector("#corePriceDisplay_desktop_feature_div .priceToPay")?.textContent ?? "";
}

describe("reading prices", () => {
  it("reads Amazon's ways of writing a price", () => {
    expect(centsOfPriceText("$54.59")).toBe(5459);
    expect(centsOfPriceText("$1,054.59")).toBe(105459);
    expect(centsOfPriceText("$19.")).toBe(1900);
    expect(centsOfPriceText("$7.5")).toBe(750);
    expect(centsOfPriceText("free")).toBeNull();
  });

  it("reads the price paid from its whole and fraction when its spoken copy is blank", () => {
    const page = savedPage(NEW_ONLY_PAGE);
    const offer = otherOfferOf(page);
    expect(offer?.otherPriceCents).toBe(19999);
    expect(offer?.defaultPriceCents).toBeGreaterThan(1000);
    expect(offer?.defaultPriceCents).toBeLessThan(10000);
    expect(offer?.shipsFree).toBe(true);
    expect(offer?.offersAddress).toContain("/gp/offer-listing/");
  });
});

describe("when there is a line", () => {
  it("draws none when every other new offer is dearer", () => {
    const page = savedPage(NEW_ONLY_PAGE);
    drawOtherOfferLine(page, true);
    expect(page.getElementById(OTHER_OFFER_LINE_ID)).toBeNull();
  });

  it("draws none for a New & Used offer, which may be a used item", () => {
    const page = savedPage(NEW_AND_USED_PAGE);
    expect(otherOfferOf(page)).toBeNull();
    drawOtherOfferLine(page, true);
    expect(page.getElementById(OTHER_OFFER_LINE_ID)).toBeNull();
  });

  it("draws none when the box's address would run a script or leave Amazon", () => {
    for (const address of ["javascript:alert(1)", "https://example.com/gp/offer-listing/"]) {
      const page = savedPage(NEW_ONLY_PAGE);
      setOtherPrice(page, "$1.00");
      page.getElementById("aod-ingress-link")?.setAttribute("href", address);
      drawOtherOfferLine(page, true);
      expect(page.getElementById(OTHER_OFFER_LINE_ID), address).toBeNull();
    }
  });

  it("draws none when the box is missing", () => {
    const page = savedPage(NEW_ONLY_PAGE);
    page.getElementById("aod-ingress-link")?.remove();
    drawOtherOfferLine(page, true);
    expect(page.getElementById(OTHER_OFFER_LINE_ID)).toBeNull();
  });

  it("draws one line after the price block when a new offer is cheaper, the price paid untouched", () => {
    const page = savedPage(NEW_ONLY_PAGE);
    const pricePaidBefore = pricePaidWords(page);
    const offerBefore = otherOfferOf(page);
    const defaultCents = offerBefore?.defaultPriceCents ?? 0;
    setOtherPrice(page, `$${((defaultCents - 410) / 100).toFixed(2)}`);
    drawOtherOfferLine(page, true);
    const line = page.getElementById(OTHER_OFFER_LINE_ID);
    expect(line?.textContent).toBe(
      "No Sale: Another seller has this new for $4.10 less, with free shipping. See offers",
    );
    expect(line?.previousElementSibling?.id).toBe("corePriceDisplay_desktop_feature_div");
    expect(line?.querySelector("a")?.getAttribute("href")).toContain("/gp/offer-listing/");
    expect(pricePaidWords(page)).toBe(pricePaidBefore);
  });

  it("counts the other offer's shipping", () => {
    const page = savedPage(NEW_ONLY_PAGE);
    const defaultCents = otherOfferOf(page)?.defaultPriceCents ?? 0;
    setOtherPrice(page, `$${((defaultCents - 600) / 100).toFixed(2)}`, "+ $5.99 shipping");
    const offer = otherOfferOf(page);
    expect(offer?.shippingCents).toBe(599);
    expect(offer === null ? null : cheaperByCents(offer)).toBeNull();
  });

  it("says shipping is included when the other offer charges for it", () => {
    const page = savedPage(NEW_ONLY_PAGE);
    const defaultCents = otherOfferOf(page)?.defaultPriceCents ?? 0;
    setOtherPrice(page, `$${((defaultCents - 900) / 100).toFixed(2)}`, "+ $1.99 shipping");
    drawOtherOfferLine(page, true);
    expect(page.getElementById(OTHER_OFFER_LINE_ID)?.textContent).toContain(
      "for $7.01 less, shipping included.",
    );
  });

  it("draws none for a gap under 50 cents or under 1% of the price", () => {
    expect(
      cheaperByCents({
        defaultPriceCents: 2000,
        otherPriceCents: 1960,
        shippingCents: 0,
        shipsFree: true,
        offersAddress: "",
      }),
    ).toBeNull();
    expect(
      cheaperByCents({
        defaultPriceCents: 90000,
        otherPriceCents: 89200,
        shippingCents: 0,
        shipsFree: true,
        offersAddress: "",
      }),
    ).toBeNull();
    expect(
      cheaperByCents({
        defaultPriceCents: 90000,
        otherPriceCents: 89000,
        shippingCents: 0,
        shipsFree: true,
        offersAddress: "",
      }),
    ).toBe(1000);
  });
});

describe("the line over time", () => {
  it("is drawn once however often the page changes, and goes when switched off", () => {
    const page = savedPage(NEW_ONLY_PAGE);
    const defaultCents = otherOfferOf(page)?.defaultPriceCents ?? 0;
    setOtherPrice(page, `$${((defaultCents - 300) / 100).toFixed(2)}`);
    drawOtherOfferLine(page, true);
    drawOtherOfferLine(page, true);
    expect(page.querySelectorAll(`#${OTHER_OFFER_LINE_ID}`)).toHaveLength(1);
    drawOtherOfferLine(page, false);
    expect(page.getElementById(OTHER_OFFER_LINE_ID)).toBeNull();
  });

  it("follows a new price when the page redraws the offers", () => {
    const page = savedPage(NEW_ONLY_PAGE);
    const defaultCents = otherOfferOf(page)?.defaultPriceCents ?? 0;
    setOtherPrice(page, `$${((defaultCents - 300) / 100).toFixed(2)}`);
    drawOtherOfferLine(page, true);
    setOtherPrice(page, `$${((defaultCents - 500) / 100).toFixed(2)}`);
    drawOtherOfferLine(page, true);
    expect(page.getElementById(OTHER_OFFER_LINE_ID)?.textContent).toContain("$5.00 less");
    setOtherPrice(page, "$999.99");
    drawOtherOfferLine(page, true);
    expect(page.getElementById(OTHER_OFFER_LINE_ID)).toBeNull();
  });
});
