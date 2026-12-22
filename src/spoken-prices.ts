/**
 * The price paid where a shop writes the sale into the same piece of text. Most are sentences
 * for a screen reader, on three shops: Etsy's "Sale Price $11.00", Walmart's "Price Now $79.98 Was $129.00", on the card
 * and in the name of its link, Amazon's "$19.97 with 90 percent savings" and "Deal Price: $59.99". One is seen too: a Walmart product page's "Now $134.00". The
 * stylesheet cannot shorten a sentence, and hiding it would silence the price, so the content
 * script takes the sale's words out of the sentence and leaves the price: a shopper who listens
 * judges the price on its own too. Switched off, the shop's own words go back.
 *
 * It waits, on every shop but Amazon, until the page has loaded: a page still being
 * put together by the shop's own code would take the change for an error and draw itself again.
 */
import type { Shop } from "./shops.ts";

/** The elements of each shop that hold a spoken price with the sale in it. */
const SPOKEN_PRICE_SELECTORS: Readonly<Partial<Record<Shop, string>>> = {
  amazon:
    "#apex-pricetopay-accessibility-label, .apex-pricetopay-accessibility-label, #pqv-price ~ p, [data-testid='price-section'] .a-price > .a-offscreen",
  walmart: [
    "[data-testid='unified-global-product-price-a11y-text']",
    "[data-test-id='gpt-price-flex-container'] > [data-test-id='gpt-main-price-display'] + span",
    "[data-testid^='desktop-variant-label-'] > span",
    "a[link-identifier] > span",
    "a[link-identifier] > span > h3",
    "[data-testid='price-wrap'] [itemprop='price']",
  ].join(", "),
  etsy: ".lc-price > .wt-screen-reader-only",
};

/** The sale's words inside a spoken price, each with what takes its place. */
const SPOKEN_SALE_WORDS: readonly (readonly [RegExp, string])[] = [
  [/,?\s+was \$[\d,.]*\d/gi, ""],
  [/\bnow (?=\$)/gi, ""],
  [/\bsale (?=price \$)/gi, ""],
  [/\bdeal price: (?=\$)/gi, ""],
  [
    /^((rollback|clearance|reduced price|(flash |holiday |early )?deal|low stock|in [\d,.]+k?\+? people's carts|[\d,.]+k?\+? bought since yesterday), )+/i,
    "",
  ],
  [/\s+with \d+ percent savings/gi, ""],
  [/^\s*\d+% savings\s*$/i, " "],
];

/**
 * Take the sale's words out of a spoken price.
 *
 * @param spokenText - The sentence, as the shop wrote it.
 * @returns The sentence with the price paid alone; the same text when it names no sale.
 */
export function withoutSaleWords(spokenText: string): string {
  return SPOKEN_SALE_WORDS.reduce(
    (text, [saleWords, replacement]) => text.replace(saleWords, replacement),
    spokenText,
  );
}

/** The spoken prices of a page, shortened while No Sale is on and given back when it is not. */
export interface SpokenPrices {
  /** Shorten the spoken prices in a part of the page. */
  shorten(root: Element): void;
  /** Put the shop's own words back wherever they were shortened. */
  restore(): void;
}

/**
 * Make the keeper of a page's spoken prices.
 *
 * @param shop - The page's shop.
 * @returns The keeper; it does nothing on a shop whose spoken prices name no sale.
 */
export function spokenPrices(shop: Shop): SpokenPrices {
  const selector = SPOKEN_PRICE_SELECTORS[shop];
  const wordsByTextPiece = new Map<Node, { readonly shopWords: string; readonly ours: string }>();
  return {
    shorten(root: Element): void {
      if (selector === undefined) {
        return;
      }
      for (const textPiece of wordsByTextPiece.keys()) {
        if (!textPiece.isConnected) {
          wordsByTextPiece.delete(textPiece);
        }
      }
      const around = root.closest(selector);
      const sentences = [
        ...(around === null ? [] : [around]),
        ...Array.from(root.querySelectorAll(selector)),
      ];
      for (const sentence of sentences) {
        for (const textPiece of Array.from(sentence.childNodes)) {
          const shopWords = textPiece.nodeType === Node.TEXT_NODE ? textPiece.nodeValue : null;
          const ours = shopWords === null ? null : withoutSaleWords(shopWords);
          if (shopWords !== null && ours !== null && ours !== shopWords) {
            textPiece.nodeValue = ours;
            wordsByTextPiece.set(textPiece, { shopWords, ours });
          }
        }
      }
    },
    restore(): void {
      for (const [textPiece, words] of wordsByTextPiece) {
        // Words the shop has written since are its own, and stay.
        if (textPiece.nodeValue === words.ours) {
          textPiece.nodeValue = words.shopWords;
        }
      }
      wordsByTextPiece.clear();
    },
  };
}
