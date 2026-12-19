/**
 * Pressure a shop puts beside a price to hurry the decision: "Only 3 left in stock - order soon",
 * "1K+ bought in past month", "In 20+ carts", "12 watchers", "Selling fast", "Deal ends in
 * 04:12:33". No Sale hides it on every shop it works on, Amazon included, so the shopper judges the
 * price on its own and in their own time, the same promise as the hidden "was" price.
 *
 * The shops write these lines as plain text in elements that also hold true news (Amazon's
 * availability line also says "In Stock" and "Currently unavailable"), so they are found by their
 * words, never by a class. A line is pressure only when its whole text, spaces folded, matches one
 * of the patterns below from start to end: "Only 3 left in stock" goes, a product named "Only
 * Natural Pet" does not.
 *
 * What is never hidden: an element that holds or is the price paid (the shop's own guard, as for
 * the sale framing), an element that holds a link, a button or a form field, and any line with a
 * money amount in it. Delivery cut-offs ("Order within 3 hrs 20 mins") stay: they say when the
 * parcel comes, which the shopper needs.
 *
 * The content script marks what it finds with `URGENCY_ATTRIBUTE`, its value the line's kind; the
 * shop's stylesheet hides what is marked while the switch is on (`URGENCY_RULE`, and
 * `LOW_STOCK_RULE` for low stock), unless the shopper chose in the popup to keep those lines
 * (`pressure-settings.ts`).
 */
import { KEEP_LOW_STOCK_ATTRIBUTE, KEEP_PRESSURE_ATTRIBUTE } from "./pressure-settings.ts";
import { type SaleFramingRule, SWITCHED_OFF_ATTRIBUTE } from "./sale-framing-rules.ts";

/** The mark the content script puts on a line it found to be pressure. */
export const URGENCY_ATTRIBUTE = "data-no-sale-urgency";

/** A count as shops write it: "3", "1,200", "1K", "20+", "1.5K+". */
const COUNT = String.raw`\d[\d,.]*\s?[kKmM]?\+?`;

/** Each kind of pressure line, whole text from start to end, with why it goes. */
export const URGENCY_PATTERNS: readonly { readonly name: string; readonly pattern: RegExp }[] = [
  {
    name: "low-stock",
    pattern: new RegExp(
      String.raw`^(hurry[,!]? )?only ${COUNT} (left|remaining)( in stock)?( (and|but) in ${COUNT} (other )?(people'?s )?carts?)?([ .,(–—-]+((order|buy) (it )?soon|more on the way)\)?)*[.!]?$`,
      "i",
    ),
  },
  {
    name: "bought-recently",
    pattern: new RegExp(
      String.raw`^(in demand[.!]? )?${COUNT} (people )?(have )?(bought|sold|purchased)( this)?( (in|over|within))?( the)? (past|last|since) (\d+ )?(hours?|days?|week|month|yesterday)[.!]?$`,
      "i",
    ),
  },
  {
    name: "sold-count",
    pattern: new RegExp(String.raw`^${COUNT} (sold|claimed)[.!]?$|^\d{1,3}% claimed$`, "i"),
  },
  {
    name: "in-carts",
    pattern: new RegExp(
      `^in (over )?${COUNT} (other )?(people'?s )?carts?[.!]?$|^${COUNT} (people )?(have this|added this) (in|to) (their )?carts?[.!]?$`,
      "i",
    ),
  },
  {
    name: "watching-now",
    pattern: new RegExp(
      `^${COUNT} (people )?(are )?(viewing|looking at|watching)( this)?( (item|product|now|right now))*[.!]?$|^${COUNT} watch(ers|ed)( in the (past|last) (24 hours|day))?[.!]?$`,
      "i",
    ),
  },
  {
    name: "hurry-words",
    pattern:
      /^(selling fast|going fast|almost gone|low stock|limited stock|last one|last chance|hurry( up)?|high demand|popular right now|limited quantit(y|ies)( available| left)?)[.!]*$/i,
  },
  {
    name: "deal-ends",
    pattern:
      /^((deal|sale|offer|price) )?ends in:? ?(\d+(:\d+)* ?(d|h|m|s|hrs?|mins?|secs?|days?|hours?|minutes?|seconds?)? ?)+$/i,
  },
];

/** The elements whose whole words can be a pressure line: short lines of text, not containers. */
const CANDIDATE_SELECTOR = "span, div, p, li, small, strong, b, em, i, font";

/** The longest line read: every pressure line is shorter; longer text is a description. */
const LONGEST_LINE_CHARACTERS = 90;

/** What a pressure line never holds: a way to act on the page. */
const ACTIONABLE_SELECTOR = "a, button, input, select, textarea, [role='button']";

/** Money in a line: a line that names a price is about the price, and stays. */
const MONEY_PATTERN = /[$€£¥]\s?\d|\d\s?[$€£¥]|\bUS ?\$/;

/** The start of both pressure rules: switched on, and pressure lines not all kept. */
const WHILE_HIDING_PRESSURE = `html:not([${SWITCHED_OFF_ATTRIBUTE}]):not([${KEEP_PRESSURE_ATTRIBUTE}])`;

/** The stylesheet rule that hides the pressure lines the content script marked, but low stock. */
export const URGENCY_RULE: SaleFramingRule = {
  name: "marked-urgency",
  selector: `${WHILE_HIDING_PRESSURE} [${URGENCY_ATTRIBUTE}]:not([${URGENCY_ATTRIBUTE}='low-stock'])`,
  reason:
    "A pressure line (recent buyers, carts, watchers, countdowns), marked by the content script.",
  countsThePage: true,
};

/** The stylesheet rule that hides the low-stock lines the content script marked. */
export const LOW_STOCK_RULE: SaleFramingRule = {
  name: "marked-low-stock",
  selector: `${WHILE_HIDING_PRESSURE}:not([${KEEP_LOW_STOCK_ATTRIBUTE}]) [${URGENCY_ATTRIBUTE}='low-stock']`,
  reason: 'A low-stock line ("Only 3 left in stock - order soon"), marked by the content script.',
  countsThePage: true,
};

/**
 * Say which pattern, if any, a line of words matches.
 *
 * @param words - The words of an element, spaces folded and ends trimmed.
 * @returns The pattern's name, or null when the line is not pressure.
 */
export function urgencyKindOf(words: string): string | null {
  if (words.length === 0 || words.length > LONGEST_LINE_CHARACTERS || MONEY_PATTERN.test(words)) {
    return null;
  }
  const matched = URGENCY_PATTERNS.find((urgencyPattern) => urgencyPattern.pattern.test(words));
  return matched?.name ?? null;
}

/** Return the words of an element, as a shopper reads them: spaces folded, ends trimmed. */
function wordsOf(element: Element): string {
  const words = (element.textContent ?? "").replace(/\s+/g, " ").trim();
  return words;
}

/**
 * Return the pressure lines in a page or a part of one, each once. An element that is or holds the
 * price paid, or holds a link, button or form field, is never returned.
 *
 * @param root - The page, or an element added to it.
 * @param pricePaidSelector - The shop's price paid, which is never hidden.
 * @returns The elements to mark, each with its line's kind.
 */
export function urgencyElements(
  root: ParentNode,
  pricePaidSelector: string,
): { readonly element: Element; readonly kind: string }[] {
  const rootMatches = root instanceof Element && root.matches(CANDIDATE_SELECTOR) ? [root] : [];
  const candidates = [...rootMatches, ...Array.from(root.querySelectorAll(CANDIDATE_SELECTOR))];
  const found = candidates.flatMap((candidate) => {
    const textLength = candidate.textContent?.length ?? 0;
    if (textLength === 0 || textLength > LONGEST_LINE_CHARACTERS * 3) {
      return [];
    }
    const kind = urgencyKindOf(wordsOf(candidate));
    if (kind === null) {
      return [];
    }
    const isSafeToHide =
      !candidate.matches(pricePaidSelector) &&
      candidate.querySelector(pricePaidSelector) === null &&
      candidate.querySelector(ACTIONABLE_SELECTOR) === null &&
      candidate.closest(ACTIONABLE_SELECTOR) === null;
    return isSafeToHide ? [{ element: candidate, kind }] : [];
  });
  return found;
}
