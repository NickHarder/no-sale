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
 * the sale framing), an element that holds a link, a button or a form field, a product's name or a
 * review, and any line with a money amount in it. Delivery cut-offs ("Order within 3 hrs 20 mins") stay: they say when the
 * parcel comes, which the shopper needs.
 *
 * The content script marks what it finds with `URGENCY_ATTRIBUTE`, its value the line's kind; the
 * shop's stylesheet hides what is marked while the switch is on (`URGENCY_RULE`, and
 * `LOW_STOCK_RULE` for low stock), unless the shopper chose in the popup to keep those lines
 * (`pressure-settings.ts`).
 */
import { KEEP_LOW_STOCK_ATTRIBUTE, KEEP_PRESSURE_ATTRIBUTE } from "./pressure-settings.ts";
import { type SaleFramingRule, SWITCHED_OFF_ATTRIBUTE } from "./sale-framing-rules.ts";
import { shortWordsOf } from "./text-lines.ts";

/** The mark the content script puts on a line it found to be pressure. */
export const URGENCY_ATTRIBUTE = "data-no-sale-urgency";

/** A count as shops write it: "3", "1,200", "1K", "20+", "1.5K+". */
const COUNT = String.raw`\d[\d,.]*\s?[kKmM]?\+?`;

/** A unit of a countdown: "2h", "15 minutes". */
const TIME_UNIT = "(days?|d|hours?|hrs?|h|minutes?|mins?|m|seconds?|secs?|s)";

/** Each kind of pressure line, whole text from start to end, with why it goes. */
export const URGENCY_PATTERNS: readonly { readonly name: string; readonly pattern: RegExp }[] = [
  {
    name: "low-stock",
    pattern: new RegExp(
      String.raw`^(hurry[,!]? )?only ${COUNT} (left|remaining)( in stock)?( (and|but) in ${COUNT} (other )?(people'?s )?carts?)?( at [\p{L}\d .,'’&-]{2,60})?([ .,(–—-]+((order|buy) (it )?soon|more on the way)\)?)*[.!]?$`,
      "iu",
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
    pattern: new RegExp(
      String.raw`^${COUNT} (sold|claimed)( today)?[.!]?$|^\d{1,3}% claimed$`,
      "i",
    ),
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
      `^(people want this[.!]? )?${COUNT} (people )?(are )?(viewing|looking at|watching)( this)?( (item|product|now|right now))*[.!]?$|^${COUNT} watch(ers|ed)( in the (past|last) (24 hours|day))?[.!]?$`,
      "i",
    ),
  },
  {
    name: "hurry-words",
    pattern:
      /^(selling fast|going fast|almost gone|low stock|limited stock|last one|last chance|hurry( up)?|high demand|popular( right)? now|people want this|limited quantit(y|ies)( available| left)?)[.!]*$/i,
  },
  {
    name: "deal-ends",
    // Each later number needs its unit: with every part optional, a long run of digits a hostile
    // listing writes would take the pattern minutes to refuse, and the page would hang.
    pattern: new RegExp(
      `^((deal|sale|offer|price) )?ends in:? ?\\d+(:\\d+)*( ?${TIME_UNIT})?([ ,]*\\d+ ?${TIME_UNIT})*$`,
      "i",
    ),
  },
  {
    name: "deal-ends",
    // The name of what ends, on Walmart's deals pages, with the time left or with a clock after it.
    pattern:
      /^(hurry[!,]? )?([\p{L}'’]+ ){0,4}(deals?|sales?|offers?) ends? in:?( \d+ (days?|hours?|minutes?|seconds?))*$/iu,
  },
  {
    name: "deal-ends",
    // A clock alone, down to its seconds: a time without them may be how long a thing takes.
    pattern: /^(\d+ ?:? ?(days?|hours?|minutes?|mins?) ?:? ?){1,3}\d+ ?:? ?(seconds?|secs?)$/i,
  },
];

/** The elements whose whole words can be a pressure line: short lines of text, not containers. */
const CANDIDATE_SELECTOR = "span, div, p, li, small, strong, b, em, i, font, clg-signal";

/** A word every pressure line has in one piece: text without one is passed over unread. */
const TELLING_WORD_PATTERN =
  /left|remaining|bought|sold|purchased|claimed|cart|viewing|looking|watch|fast|gone|stock|last|hurry|demand|popular|limited|want this|ends? in|ends|seconds|secs/i;

/** The longest line read: every pressure line is shorter; longer text is a description. */
const LONGEST_LINE_CHARACTERS = 90;

/** What a pressure line never holds: a way to act on the page. */
const ACTIONABLE_SELECTOR = "a, button, input, select, textarea, [role='button']";

/**
 * Where a line is a name or someone's opinion, not the shop's hurry: a book called "Last Chance", a
 * review that says "Almost gone!".
 */
const NAME_OR_REVIEW_SELECTOR =
  "h1, h2, h3, h4, h5, h6, [role='heading'], [itemprop='name'], #productTitle, [data-automation-id='product-title'], [data-test*='product-title'], [class*='product-title'], [class*='card__title'], [data-hook*='review'], [itemprop='review']";

/** Etsy's badge on a card's photo: a label by nature, never the words of the link around it. */
const BADGE_SELECTOR = "clg-signal";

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

/** Say whether an element is, or holds, the price paid, or the empty place it will be written in. */
function holdsPricePaid(element: Element, pricePaidSelector: string): boolean {
  const pricesPaid = [
    ...(element.matches(pricePaidSelector) ? [element] : []),
    ...Array.from(element.querySelectorAll(pricePaidSelector)),
  ];
  // Target's price and the "10k+" of "10k+ bought in last month" are the same kind of piece: only
  // the one with money in it, or nothing yet, is a price.
  return pricesPaid.some((price) => {
    const priceWords = (price.textContent ?? "").trim();
    return priceWords === "" || MONEY_PATTERN.test(priceWords);
  });
}

/**
 * Say whether a line sits in a control it would empty or misname if it went: any button or field,
 * and a link whose words it is, such as a menu's "Last chance". A link around a whole product card,
 * its price included, or a badge on a product's photo, loses only the line.
 */
function isAControlsWords(element: Element): boolean {
  const control = element.closest(ACTIONABLE_SELECTOR);
  if (control === null) {
    return false;
  }
  const isProductCard =
    control.matches("a") &&
    (element.matches(BADGE_SELECTOR) || MONEY_PATTERN.test(control.textContent ?? ""));
  return !isProductCard || control.parentElement?.closest(ACTIONABLE_SELECTOR) != null;
}

/** Say whether a pressure line can be hidden without hiding a price, a name or a control. */
function isSafeToHide(element: Element, pricePaidSelector: string): boolean {
  const isSafe =
    element.matches(CANDIDATE_SELECTOR) &&
    !isAControlsWords(element) &&
    element.closest(NAME_OR_REVIEW_SELECTOR) === null &&
    element.querySelector(ACTIONABLE_SELECTOR) === null &&
    !holdsPricePaid(element, pricePaidSelector);
  return isSafe;
}

/** A pressure line found in a page: the element to mark, and its line's kind. */
export interface UrgencyLine {
  readonly element: Element;
  readonly kind: string;
}

/**
 * Return the largest element around a piece of text whose whole words are one pressure line, so a
 * line written in several pieces ("Only 2 left" and " at Springfield") goes whole.
 */
function largestLineAround(textPiece: Node, pricePaidSelector: string): UrgencyLine | null {
  let largestLine: UrgencyLine | null = null;
  let element = textPiece.parentElement;
  while (element !== null) {
    const words = shortWordsOf(element);
    // What is around a text too long to be a line is longer still.
    if (words === null || words.length > LONGEST_LINE_CHARACTERS) {
      break;
    }
    const kind = urgencyKindOf(words);
    if (kind !== null && isSafeToHide(element, pricePaidSelector)) {
      largestLine = { element, kind };
    }
    element = element.parentElement;
  }
  return largestLine;
}

/**
 * Return the pressure lines in a page or a part of one, each once. An element that is or holds the
 * price paid, holds a link, button or form field, is the words of one, or is a product's name, is
 * never returned.
 *
 * @param root - The page, or an element added to it.
 * @param pricePaidSelector - The shop's price paid, which is never hidden.
 * @returns The elements to mark, each with its line's kind.
 */
export function urgencyElements(root: Node, pricePaidSelector: string): UrgencyLine[] {
  const page = root.ownerDocument ?? (root as Document);
  const walker = page.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const lineByElement = new Map<Element, UrgencyLine>();
  while (walker.nextNode() !== null) {
    const piece = walker.currentNode as Text;
    // A pressure line is short; a longer piece is a description, or a script, and is never copied.
    if (piece.length > LONGEST_LINE_CHARACTERS * 2 || !TELLING_WORD_PATTERN.test(piece.data)) {
      continue;
    }
    const line = largestLineAround(piece, pricePaidSelector);
    if (line !== null) {
      lineByElement.set(line.element, line);
    }
  }
  return Array.from(lineByElement.values());
}
