/**
 * The audit's profile of saved Amazon pages: where the sale framing sits in the markup.
 *
 * It reads every `.html` file of a folder with happy-dom (no script is run, nothing is fetched) and
 * prints, for each page, the price paid, the "was" price with its label, the savings, the deal
 * badges and coupons, and every struck-through price with the feature block that holds it. The
 * audit's data-quality area is written from its output, and it runs again on any new saved page.
 *
 * Run: `node tools/profile-amazon-pages.ts <folder of saved pages>`
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { Window } from "happy-dom";

/** One struck-through price and the nearest feature block around it. */
interface StruckPrice {
  readonly shownText: string;
  readonly labelText: string;
  readonly featureBlockId: string;
}

/** What the profile finds on one saved page. */
interface PageProfile {
  readonly fileName: string;
  readonly pageKind: "product" | "search" | "other";
  readonly pricePaidTexts: readonly string[];
  readonly basisPriceTexts: readonly string[];
  readonly savingsTexts: readonly string[];
  readonly dealBadgeTexts: readonly string[];
  readonly couponTexts: readonly string[];
  readonly struckPrices: readonly StruckPrice[];
  readonly searchCardCount: number;
  readonly searchCardsWithStruckPriceCount: number;
}

/** Collapse the whitespace of a text the way a reader sees it. */
function visibleText(text: string | null | undefined): string {
  const collapsedText = (text ?? "").replace(/\s+/g, " ").trim();
  return collapsedText;
}

/** Return the distinct visible texts of the elements a selector matches, empty ones left out. */
function distinctTextsOf(document: Document, selector: string): string[] {
  const texts = Array.from(document.querySelectorAll(selector), (element) =>
    visibleText(element.textContent),
  );
  const distinctTexts = Array.from(new Set(texts.filter((text) => text.length > 0)));
  return distinctTexts;
}

/** Return the id of the nearest ancestor that names a feature block, or "(none)". */
function featureBlockIdOf(element: Element): string {
  const featureBlock = element.closest("[id$='_feature_div'], [id^='apex'], [data-component-type]");
  if (featureBlock === null) {
    return "(none)";
  }
  const blockId = featureBlock.id || featureBlock.getAttribute("data-component-type") || "(none)";
  return blockId;
}

/** Return the label written just before a struck-through price, such as "List Price:". */
function labelBefore(element: Element): string {
  const parentText = visibleText(element.parentElement?.textContent);
  const shownText = visibleText(element.querySelector(".a-offscreen")?.textContent);
  const labelText = shownText.length > 0 ? (parentText.split(shownText)[0] ?? "") : parentText;
  return visibleText(labelText).slice(0, 40);
}

/** Profile one saved page's document. */
function profileOf(fileName: string, document: Document): PageProfile {
  const searchCards = Array.from(
    document.querySelectorAll("div[data-component-type='s-search-result']"),
  );
  const isProductPage = document.querySelector("#dp, #dp-container, #ppd") !== null;
  const pageKind = isProductPage ? "product" : searchCards.length > 0 ? "search" : "other";
  const struckPrices = Array.from(
    document.querySelectorAll(".a-text-price[data-a-strike='true']"),
    (element) => ({
      shownText: visibleText(element.querySelector(".a-offscreen")?.textContent),
      labelText: labelBefore(element),
      featureBlockId: featureBlockIdOf(element),
    }),
  );
  const searchCardsWithStruckPrice = searchCards.filter(
    (card) => card.querySelector(".a-text-price[data-a-strike='true']") !== null,
  );
  return {
    fileName,
    pageKind,
    pricePaidTexts: distinctTextsOf(
      document,
      ".priceToPay .a-offscreen, .apexPriceToPay .a-offscreen, #corePrice_feature_div .a-price:not(.a-text-price) .a-offscreen",
    ),
    basisPriceTexts: distinctTextsOf(document, ".basisPrice"),
    savingsTexts: distinctTextsOf(document, ".savingsPercentage, .savingPriceOverride"),
    dealBadgeTexts: distinctTextsOf(
      document,
      "#dealBadge_feature_div, .dealBadge, [id*='dealBadge'], .a-badge-text",
    ),
    couponTexts: distinctTextsOf(
      document,
      "#promoPriceBlockMessage_feature_div, [id*='couponBadge'], .s-coupon-unclipped, .s-coupon-highlight-color",
    ),
    struckPrices,
    searchCardCount: searchCards.length,
    searchCardsWithStruckPriceCount: searchCardsWithStruckPrice.length,
  };
}

/** Parse a saved page with scripts, styles and frames turned off. */
function documentOf(html: string): Document {
  const window = new Window({
    settings: {
      disableJavaScriptEvaluation: true,
      disableJavaScriptFileLoading: true,
      disableCSSFileLoading: true,
      disableIframePageLoading: true,
    },
  });
  const parser = new window.DOMParser();
  // happy-dom's Document implements the DOM's, but its class is not lib.dom's `Document` type;
  // the profile only queries it, through the standard methods both share.
  const parsedDocument = parser.parseFromString(html, "text/html") as unknown as Document;
  return parsedDocument;
}

/** Profile every saved page of the folder named on the command line and print the profiles. */
function main(): void {
  const pagesFolder = process.argv[2];
  if (pagesFolder === undefined) {
    throw new Error("Name the folder of saved pages: node tools/profile-amazon-pages.ts <folder>");
  }
  const pageFileNames = readdirSync(pagesFolder)
    .filter((fileName) => fileName.endsWith(".html"))
    .sort();
  for (const fileName of pageFileNames) {
    const html = readFileSync(join(pagesFolder, fileName), "utf8");
    const profile = profileOf(fileName, documentOf(html));
    console.log(JSON.stringify(profile));
  }
}

main();
