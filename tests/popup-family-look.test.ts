/**
 * The popup keeps the extension family's look (the brand guide): the icon and the name in a header,
 * and the foot's links in the family's order, the same as Plot Armor's and Plainlink's popups.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { Window } from "happy-dom";
import { describe, expect, it } from "vitest";

/** The popup's page, as the build copies it. */
const POPUP_HTML = readFileSync(join(import.meta.dirname, "..", "src", "popup.html"), "utf8");

/** The popup parsed into a document, with no script run. */
function popupDocument(): Document {
  const window = new Window();
  window.document.write(POPUP_HTML);
  return window.document as unknown as Document;
}

describe("the popup's family look", () => {
  it("opens on a header with the icon and the name", () => {
    const header = popupDocument().querySelector("header.brand");
    expect(header?.querySelector("img")?.getAttribute("src")).toBe("icons/icon-32.png");
    expect(header?.querySelector("h1")?.textContent).toBe("No Sale");
  });

  it("ends on the family's foot: how it works, privacy, report a problem", () => {
    const footLinks = [...popupDocument().querySelectorAll("footer a")];
    expect(footLinks.map((footLink) => footLink.textContent)).toEqual([
      "How it works",
      "Privacy",
      "Report a problem",
    ]);
  });
});
