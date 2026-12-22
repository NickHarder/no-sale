/**
 * The page marker: it puts the marks the stylesheet hides on the lines that only their words tell
 * apart, the pressure lines of every shop (`urgency-rules.ts`) and the sale framing of the shops
 * beside Amazon (`other-shops-rules.ts`), and takes a mark off when the shop writes other words
 * into the same element ("Only 3 left" becoming "In Stock"), so nothing true stays hidden.
 *
 * It follows the page from its first element, a frame at a time and before that frame is drawn,
 * and reads only what was added or changed. It stops when No Sale is switched off.
 */
import {
  MARKED_FRAMING_ATTRIBUTE,
  OTHER_SHOPS_RULES,
  textFramingElements,
} from "./other-shops-rules.ts";
import { pricePaidSelectorForShop } from "./shop-rules.ts";
import type { Shop } from "./shops.ts";
import { lineTest, shortWordsOf, wholeLineAround } from "./text-lines.ts";
import { URGENCY_ATTRIBUTE, urgencyElements } from "./urgency-rules.ts";

/** An element that carries either mark. */
const ANY_MARK_SELECTOR = `[${URGENCY_ATTRIBUTE}], [${MARKED_FRAMING_ATTRIBUTE}]`;

/** Bring one mark up to date on a part of the page: on what was found, off everything else. */
function updateMarks(
  root: Element,
  attributeName: string,
  valueByElement: ReadonlyMap<Element, string>,
): void {
  const markedBefore = [
    ...(root.hasAttribute(attributeName) ? [root] : []),
    ...Array.from(root.querySelectorAll(`[${attributeName}]`)),
  ];
  for (const element of markedBefore) {
    if (!valueByElement.has(element)) {
      element.removeAttribute(attributeName);
    }
  }
  for (const [element, value] of valueByElement) {
    if (element.getAttribute(attributeName) !== value) {
      element.setAttribute(attributeName, value);
    }
  }
}

/**
 * Mark a part of a page as its words now say.
 *
 * @param root - The part to read: the whole page, a card just added, a line that changed.
 * @param shop - The page's shop.
 */
export function markPart(root: Element, shop: Shop): void {
  const pressureKinds = new Map(
    urgencyElements(root, pricePaidSelectorForShop(shop)).map((line) => [line.element, line.kind]),
  );
  updateMarks(root, URGENCY_ATTRIBUTE, pressureKinds);
  if (shop !== "amazon") {
    const framingElements = textFramingElements(root, OTHER_SHOPS_RULES[shop]);
    updateMarks(
      root,
      MARKED_FRAMING_ATTRIBUTE,
      new Map(framingElements.map((element) => [element, ""])),
    );
  }
}

/** Return the parts of a page to read again after these changes, none inside another. */
function partsToRead(changedElements: ReadonlySet<Element>): Element[] {
  const isInsideAnotherChange = (element: Element): boolean => {
    let ancestor = element.parentElement;
    while (ancestor !== null) {
      if (changedElements.has(ancestor)) {
        return true;
      }
      ancestor = ancestor.parentElement;
    }
    return false;
  };
  const parts = new Set<Element>();
  const isLine = lineTest();
  for (const element of changedElements) {
    if (!element.isConnected || isInsideAnotherChange(element)) {
      continue;
    }
    // A marked element around the change is read whole: its words are no longer what they were.
    parts.add(wholeLineAround(element.closest(ANY_MARK_SELECTOR) ?? element, isLine));
  }
  return Array.from(parts);
}

/** What has changed on a page since it was last read. */
interface Changes {
  /** The elements to read again. */
  readonly elements: Set<Element>;
  /**
   * Those elements, and the ones inside them that changed since: they are read with them, so a
   * change there needs no look of its own. A loading page arrives as thousands of such changes.
   */
  readonly readAnyway: Set<Node>;
}

/** Note an element to read again. */
function noteElement(element: Element, changes: Changes): void {
  changes.elements.add(element);
  changes.readAnyway.add(element);
}

/** Note what a change touched: the elements added, or the element whose own words changed. */
function noteChange(mutation: MutationRecord, changes: Changes): void {
  if (changes.readAnyway.has(mutation.target)) {
    return;
  }
  const parent = mutation.target.parentNode;
  if (parent !== null && changes.readAnyway.has(parent)) {
    changes.readAnyway.add(mutation.target);
    return;
  }
  const target =
    mutation.target instanceof Element ? mutation.target : mutation.target.parentElement;
  if (target === null) {
    return;
  }
  if (mutation.type === "characterData") {
    noteElement(target, changes);
    return;
  }
  let hasOwnWordsChanged = mutation.removedNodes.length > 0;
  for (const addedNode of mutation.addedNodes) {
    if (addedNode instanceof Element) {
      noteElement(addedNode, changes);
    } else if (addedNode instanceof Text && addedNode.data.trim() !== "") {
      hasOwnWordsChanged = true;
    }
  }
  // Only a line becomes other words by losing or gaining a piece: a list that lost a card has not.
  if (hasOwnWordsChanged && (target.matches(ANY_MARK_SELECTOR) || shortWordsOf(target) !== null)) {
    noteElement(target, changes);
  }
}

/** Follows a page and keeps its marks true to its words, until stopped. */
export interface PageMarker {
  /** Read the whole page, then follow it. Does nothing when already following. */
  start(): void;
  /** Stop following. The marks stay, and hide nothing while the switch is off. */
  stop(): void;
}

/**
 * Make the marker of a page.
 *
 * @param shop - The page's shop.
 * @param afterMarking - Called after each reading, with the parts read, before the frame is drawn.
 * @returns The marker, not yet started.
 */
export function pageMarker(
  shop: Shop,
  afterMarking: (parts: readonly Element[]) => void,
): PageMarker {
  const changes: Changes = { elements: new Set(), readAnyway: new Set() };
  const forgetChanges = (): void => {
    changes.elements.clear();
    changes.readAnyway.clear();
  };
  let isFollowing = false;
  let isFrameRequested = false;
  const readParts = (parts: readonly Element[]): void => {
    for (const part of parts) {
      markPart(part, shop);
    }
    afterMarking(parts);
  };
  const readChanges = (): void => {
    isFrameRequested = false;
    const parts = partsToRead(changes.elements);
    forgetChanges();
    if (isFollowing) {
      readParts(parts);
    }
  };
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      noteChange(mutation, changes);
    }
    if (!isFrameRequested && changes.elements.size > 0) {
      isFrameRequested = true;
      requestAnimationFrame(readChanges);
    }
  });
  return {
    start(): void {
      if (isFollowing) {
        return;
      }
      isFollowing = true;
      readParts([document.documentElement]);
      observer.observe(document.documentElement, {
        childList: true,
        subtree: true,
        characterData: true,
      });
    },
    stop(): void {
      isFollowing = false;
      observer.disconnect();
      forgetChanges();
    },
  };
}
