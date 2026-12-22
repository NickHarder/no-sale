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
    // The length is asked first: a long text, such as a script's, is then never copied.
    const piece = walker.currentNode as Text;
    characterCount += piece.length;
    if (characterCount > LONGEST_TEXT_CHARACTERS || pieces.length >= MOST_TEXT_PIECES) {
      return null;
    }
    pieces.push(piece.data);
  }
  return pieces.join("").replace(/\s+/g, " ").trim();
}

/** Says whether an element is short enough to be a line. */
export type LineTest = (element: Element) => boolean;

/**
 * Make a test that reads each element once, for elements asked about together: parts of a page that
 * arrive side by side have the same elements around them. The page must not change in between.
 *
 * @returns The test.
 */
export function lineTest(): LineTest {
  const answers = new Map<Element, boolean>();
  return (element) => {
    const known = answers.get(element);
    if (known !== undefined) {
      return known;
    }
    const isLine = shortWordsOf(element) !== null;
    answers.set(element, isLine);
    return isLine;
  };
}

/**
 * Return the largest element around a changed one that is still a line, so a line whose words are
 * written in several pieces is read whole; the element itself when it holds more than a line.
 *
 * @param element - The element that was added or changed.
 * @param isLine - The test, shared by the elements of one reading.
 * @returns The element to read again.
 */
export function wholeLineAround(element: Element, isLine: LineTest = lineTest()): Element {
  if (!isLine(element)) {
    return element;
  }
  let outermostLine = element;
  let parent = element.parentElement;
  while (parent !== null && isLine(parent)) {
    outermostLine = parent;
    parent = parent.parentElement;
  }
  return outermostLine;
}
