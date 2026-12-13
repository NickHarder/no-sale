/**
 * Trim a saved Amazon product page to what a test needs, so it can be committed under `tests/pages/`.
 *
 * It keeps the head's inline `<style>` elements and the parts of the product page the rules are
 * for: `#ppd` (the price blocks, the size and colour choices, the buy box) and every carousel,
 * sponsored or not (`[id^='sims-']`). It drops everything else: the reviews and the other sections, every script, frame
 * and external stylesheet, the parts' own `<style>` blocks (Amazon's widget styles, about half
 * of a page, which a test does not need), `data-` attributes longer than a short value (Amazon's JSON state, which
 * no rule reads), and Amazon's header, where the shopper's name and delivery address are (the
 * audit's SEC-01). The saved-pages test then holds every committed page to that.
 *
 * A search page has no `#ppd`: its results list, `.s-main-slot`, is kept instead, the same way.
 *
 * Run: `node tools/trim-saved-page.ts <saved page.html> <trimmed page.html>`
 */
import { readFileSync, writeFileSync } from "node:fs";

import { Window } from "happy-dom";

/** The product page's main part, kept whole: the price blocks, the choices, the buy box. */
const PRODUCT_PART_SELECTOR = "#ppd";

/** A search page's list of results, kept whole in place of `#ppd`. */
const SEARCH_RESULTS_SELECTOR = ".s-main-slot";

/** Every carousel of a product page, sponsored or not, kept because each carries sale framing of its own. */
const CAROUSEL_SELECTOR = "#dp-container [id^='sims-']";

/** A `data-` attribute longer than this many characters is dropped. */
const LONGEST_KEPT_DATA_ATTRIBUTE_CHARACTERS = 200;

/**
 * What is removed from the kept parts: code, frames, anything that would fetch, their own styles,
 * the product images' column and the accessories' dialog, which carry no price.
 */
const REMOVED_ELEMENTS_SELECTOR =
  "script, noscript, iframe, link, object, embed, template, style, #leftCol, #attachAccessoryModal_feature_div";

/** Thrown when the command line does not name the two files, or the page has no product part. */
class TrimError extends Error {
  override readonly name = "TrimError";
}

/** Return the trimmed page's HTML for a saved product page's HTML. */
function trimmedPageHtml(savedPageHtml: string): string {
  const window = new Window({
    settings: {
      disableJavaScriptEvaluation: true,
      disableJavaScriptFileLoading: true,
      disableCSSFileLoading: true,
      disableIframePageLoading: true,
    },
  });
  const parser = new window.DOMParser();
  const savedDocument = parser.parseFromString(savedPageHtml, "text/html");
  const productPart =
    savedDocument.querySelector(PRODUCT_PART_SELECTOR) ??
    savedDocument.querySelector(SEARCH_RESULTS_SELECTOR);
  if (productPart === null) {
    throw new TrimError(
      `The page has neither ${PRODUCT_PART_SELECTOR} nor ${SEARCH_RESULTS_SELECTOR}: save a product or search page.`,
    );
  }
  const outermostCarousels = Array.from(savedDocument.querySelectorAll(CAROUSEL_SELECTOR)).filter(
    (carousel) => carousel.parentElement?.closest(CAROUSEL_SELECTOR) == null,
  );
  const keptParts = [productPart, ...outermostCarousels];
  for (const keptPart of keptParts) {
    for (const removedElement of Array.from(keptPart.querySelectorAll(REMOVED_ELEMENTS_SELECTOR))) {
      removedElement.remove();
    }
    for (const element of [keptPart, ...Array.from(keptPart.querySelectorAll("*"))]) {
      const longDataAttributeNames = Array.from(element.attributes)
        .filter(
          (attribute) =>
            attribute.name.startsWith("data-") &&
            (attribute.value ?? "").length > LONGEST_KEPT_DATA_ATTRIBUTE_CHARACTERS,
        )
        .map((attribute) => attribute.name);
      for (const attributeName of longDataAttributeNames) {
        element.removeAttribute(attributeName);
      }
    }
  }
  const inlineStyles = Array.from(
    savedDocument.querySelectorAll("head style"),
    (styleElement) => styleElement.outerHTML,
  );
  const title = savedDocument.title.replace(/[<>&]/g, "");
  const trimmedHtml = [
    "<!DOCTYPE html>",
    '<html lang="en-us">',
    "<head>",
    '<meta charset="utf-8">',
    `<title>${title}</title>`,
    ...inlineStyles,
    "</head>",
    "<body>",
    '<div id="a-page"><div id="dp"><div id="dp-container">',
    ...keptParts.map((keptPart) => keptPart.outerHTML),
    "</div></div></div>",
    "</body>",
    "</html>",
    "",
  ].join("\n");
  const compactedHtml = trimmedHtml.replace(/>\s{2,}</g, ">\n<");
  return compactedHtml;
}

/** Trim the saved page the command line names into the file it names. */
function main(): void {
  const [savedPagePath, trimmedPagePath] = process.argv.slice(2);
  if (savedPagePath === undefined || trimmedPagePath === undefined) {
    throw new TrimError(
      "Name both files: node tools/trim-saved-page.ts <saved.html> <trimmed.html>",
    );
  }
  const trimmedHtml = trimmedPageHtml(readFileSync(savedPagePath, "utf8"));
  writeFileSync(trimmedPagePath, trimmedHtml);
  console.log(`${trimmedPagePath}: ${Buffer.byteLength(trimmedHtml)} bytes`);
}

main();
