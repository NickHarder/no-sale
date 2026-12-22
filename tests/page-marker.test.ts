// @vitest-environment happy-dom
/**
 * The page marker (`src/page-marker.ts`) as a page changes: a mark goes on when the shop writes
 * pressure or a sale into an element, and comes off when it writes something else there, so no true
 * news stays hidden; a change reads the line it touches, not the page.
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import { MARKED_FRAMING_ATTRIBUTE } from "../src/other-shops-rules.ts";
import { type PageMarker, pageMarker } from "../src/page-marker.ts";
import { shortWordsOf, wholeLineAround } from "../src/text-lines.ts";
import { URGENCY_ATTRIBUTE } from "../src/urgency-rules.ts";

/** The marker of the test under way, stopped after it. */
let markerUnderTest: PageMarker | null = null;

/** The parts each reading read, in order. */
let partsRead: string[][] = [];

/** Give the page this body and follow it. */
function followPage(bodyHtml: string, shop: "amazon" | "walmart"): PageMarker {
  document.body.innerHTML = bodyHtml;
  partsRead = [];
  const marker = pageMarker(shop, (parts) => {
    partsRead.push(parts.map((part) => part.id || part.tagName));
  });
  markerUnderTest = marker;
  marker.start();
  return marker;
}

/** Let the observer and the next frame run. */
async function nextReading(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 40));
}

/** Whether an element, or one around it, carries a mark. */
function isMarked(elementId: string, attributeName: string): boolean {
  return document.getElementById(elementId)?.closest(`[${attributeName}]`) != null;
}

afterEach(() => {
  markerUnderTest?.stop();
});

describe("the page marker", () => {
  it("shows a line again once the shop writes true news into it", async () => {
    followPage(`<div id="box"><span id="stock">Only 3 left in stock</span></div>`, "amazon");
    expect(isMarked("stock", URGENCY_ATTRIBUTE)).toBe(true);
    const stockText = document.getElementById("stock")?.firstChild;
    if (stockText) {
      stockText.nodeValue = "In Stock";
    }
    await nextReading();
    expect(isMarked("stock", URGENCY_ATTRIBUTE)).toBe(false);
  });

  it("shows a badge again once the shop reuses it for something that is no sale", async () => {
    followPage(
      `<span id="badge" data-testid="badgeTagComponent"><span id="words">Deal</span></span>`,
      "walmart",
    );
    expect(isMarked("badge", MARKED_FRAMING_ATTRIBUTE)).toBe(true);
    const words = document.getElementById("words");
    if (words !== null) {
      words.textContent = "Best seller";
    }
    await nextReading();
    expect(isMarked("badge", MARKED_FRAMING_ATTRIBUTE)).toBe(false);
  });

  it("marks a line completed piece by piece, whole", async () => {
    followPage(`<div id="line"><span>Only 2 left</span></div>`, "walmart");
    const line = document.getElementById("line");
    const place = document.createElement("span");
    place.id = "place";
    place.textContent = " at Springfield";
    line?.append(place);
    await nextReading();
    expect(isMarked("place", URGENCY_ATTRIBUTE)).toBe(true);
  });

  it("reads the part added, not the page around it", async () => {
    followPage(
      `<main id="page">${"<p>Some long description of a product.</p>".repeat(30)}</main>`,
      "amazon",
    );
    const toast = document.createElement("div");
    toast.id = "toast";
    toast.textContent = "Selling fast";
    document.body.append(toast);
    await nextReading();
    expect(partsRead).toEqual([["HTML"], ["toast"]]);
    expect(isMarked("toast", URGENCY_ATTRIBUTE)).toBe(true);
  });

  it("reads a part that arrives a piece at a time once, as a page does while it loads", async () => {
    followPage(`<div id="page"></div>`, "amazon");
    const createTreeWalker = vi.spyOn(document, "createTreeWalker");
    const list = document.createElement("div");
    document.getElementById("page")?.append(list);
    const cardCount = 200;
    for (let cardIndex = 0; cardIndex < cardCount; cardIndex += 1) {
      const card = document.createElement("div");
      list.append(card);
      card.append("\n");
      card.append(document.createElement("span"));
      card.lastElementChild?.append("Sent in a box");
    }
    list.lastElementChild?.lastElementChild?.replaceChildren("Only 3 left in stock");
    await nextReading();
    const walkCount = createTreeWalker.mock.calls.length;
    createTreeWalker.mockRestore();
    expect(list.querySelectorAll(`[${URGENCY_ATTRIBUTE}]`)).toHaveLength(1);
    expect(walkCount).toBeLessThan(cardCount / 10);
  });

  it("reads a line moved out of a part just added", async () => {
    followPage(`<div id="page"></div><div id="aside"></div>`, "amazon");
    const added = document.createElement("div");
    document.getElementById("page")?.append(added);
    const line = document.createElement("span");
    line.id = "moved";
    added.append(line);
    document.getElementById("aside")?.append(line);
    line.append("Only 3 left in stock");
    added.remove();
    await nextReading();
    expect(isMarked("moved", URGENCY_ATTRIBUTE)).toBe(true);
  });

  it("reads nothing once stopped, and the whole page when started again", async () => {
    const marker = followPage(`<p id="line">In Stock</p>`, "amazon");
    marker.stop();
    const line = document.getElementById("line");
    if (line !== null) {
      line.textContent = "Selling fast";
    }
    await nextReading();
    expect(isMarked("line", URGENCY_ATTRIBUTE)).toBe(false);
    marker.start();
    expect(isMarked("line", URGENCY_ATTRIBUTE)).toBe(true);
  });
});

describe("reading a line", () => {
  it("gives up on more than a line", () => {
    document.body.innerHTML = `<p id="long">${"word ".repeat(100)}</p><p id="short"> two \n words </p>`;
    expect(shortWordsOf(document.getElementById("long") as Element)).toBeNull();
    expect(shortWordsOf(document.getElementById("short") as Element)).toBe("two words");
    expect(wholeLineAround(document.getElementById("short") as Element).id).toBe("short");
  });
});
