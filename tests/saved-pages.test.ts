// @vitest-environment happy-dom
/**
 * EV-06, nothing personal in a saved page: every page under `tests/pages/` is listed in its index,
 * carries no script, and holds neither Amazon's greeting by name nor a delivery line (the audit's
 * SEC-01). A page saved while signed in fails here before it can be committed.
 */
import { readdirSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { SAVED_PAGES_FOLDER, savedPageHtml, savedPages } from "./saved-pages.ts";

/** Amazon's greeting by name; only "Hello, sign in", the signed-out one, may appear. */
const GREETING_PATTERN = /Hello,\s+(?!sign in)[A-Z][^<\s]*/;

/** The header's delivery line, which names the shopper's town or address. */
const DELIVERY_LINE_PATTERN = /glow-ingress|Deliver to\s/;

describe("the saved pages", () => {
  it("are each listed in the index, and the index lists no page that is missing", () => {
    const htmlFileNames = readdirSync(SAVED_PAGES_FOLDER)
      .filter((fileName) => fileName.endsWith(".html"))
      .sort();
    const listedFileNames = savedPages()
      .map((savedPage) => savedPage.fileName)
      .sort();
    expect(listedFileNames).toEqual(htmlFileNames);
  });

  it("include a page with no sale, so a rule that hides too much fails", () => {
    const pagesWithNoSale = savedPages().filter((savedPage) => !savedPage.hasSale);
    expect(pagesWithNoSale.length).toBeGreaterThan(0);
  });

  for (const savedPage of savedPages()) {
    describe(savedPage.fileName, () => {
      const pageHtml = savedPageHtml(savedPage);

      it("holds no greeting by name", () => {
        expect(pageHtml).not.toMatch(GREETING_PATTERN);
      });

      it("holds no delivery line", () => {
        expect(pageHtml).not.toMatch(DELIVERY_LINE_PATTERN);
      });

      it("holds no script", () => {
        expect(pageHtml).not.toMatch(/<script/i);
      });

      it("was saved from an Amazon product or search address", () => {
        const addressPattern =
          savedPage.kind === "product"
            ? /^https:\/\/www\.amazon\.com\/dp\/[A-Z0-9]{10}$/
            : /^https:\/\/www\.amazon\.com\/s\?k=[^&]+$/;
        expect(savedPage.address).toMatch(addressPattern);
      });
    });
  }
});
