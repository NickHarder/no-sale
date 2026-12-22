/**
 * How the content script reads a page's short lines of words without reading the whole page: text
 * is gathered piece by piece and given up on as soon as it is longer than any line No Sale looks
 * for, so a change inside a page of thousands of elements costs only the line it touches.
 */

/** The longest text gathered, spaces included: longer text is a description, not a line. */
const LONGEST_TEXT_CHARACTERS = 270;

/** The most pieces of text a line is written in; more is a list or a card. */
const MOST_TEXT_PIECES = 40;

/**
 * Return an element's text when it is short enough to be a line.
 *
 * @param element - The element to read.
 * @returns Its words, spaces folded and ends trimmed, or null when it holds more than a line.
 */
export function shortWordsOf(element: Element): string | null {
  const pieces: string[] = [];
  let characterCount = 0;
  const walker = element.ownerDocument.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  while (walker.nextNode() !== null) {
    const pieceText = walker.currentNode.nodeValue ?? "";
    characterCount += pieceText.length;
    if (characterCount > LONGEST_TEXT_CHARACTERS || pieces.length >= MOST_TEXT_PIECES) {
      return null;
    }
    pieces.push(pieceText);
  }
  return pieces.join("").replace(/\s+/g, " ").trim();
}

/**
 * Return the largest element around a changed one that is still a line, so a line whose words are
 * written in several pieces is read whole; the element itself when it holds more than a line.
 *
 * @param element - The element that was added or changed.
 * @returns The element to read again.
 */
export function wholeLineAround(element: Element): Element {
  if (shortWordsOf(element) === null) {
    return element;
  }
  let outermostLine = element;
  let parent = element.parentElement;
  while (parent !== null && shortWordsOf(parent) !== null) {
    outermostLine = parent;
    parent = parent.parentElement;
  }
  return outermostLine;
}
