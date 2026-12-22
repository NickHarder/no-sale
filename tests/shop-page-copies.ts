/**
 * Copies of the sale markup of the shops beside Amazon, as read from their own pages on 2026-12-18
 * and 2026-12-22:
 * a search card and a product page with a sale, for each of Walmart, Target, Best Buy, eBay and
 * Etsy, trimmed to the price, the framing and the badges beside them. Each says, by id, what No
 * Sale must hide and what it must keep. The unit tests read them in happy-dom
 * (`other-shops.test.ts`), the end-to-end test in Chromium at each shop's address.
 */
import type { Shop } from "../src/shops.ts";
import { SHOP_HOSTS } from "../src/shops.ts";

/** One copy of a shop's markup: what must be hidden and what must stay, by id. */
export interface ShopPageCopy {
  readonly shop: Exclude<Shop, "amazon">;
  readonly title: string;
  readonly bodyHtml: string;
  readonly hiddenIds: readonly string[];
  readonly keptIds: readonly string[];
  /** Prices the shop prints in the colour of a sale, which must be printed in ink. */
  readonly inkIds?: readonly string[];
}

/** Every copy, two or more a shop. */
export const SHOP_PAGE_COPIES: readonly ShopPageCopy[] = [
  {
    shop: "walmart",
    title: "a search card with a reduced price and a Deal badge",
    bodyHtml: `
      <div data-test-id="gpt-product-flag-container"><div>
        <span id="deal-badge" data-testid="badgeTagComponent"><span>Deal</span></span>
      </div></div>
      <div data-test-id="gpt-product-flag-container"><div>
        <span id="best-seller" data-testid="badgeTagComponent"><span>Best seller</span></span>
      </div></div>
      <span class="ld_Ec" data-testid="unified-global-product-price-a11y-text">Price Now $79.98 Was $129.00</span>
      <div aria-hidden="true" data-testid="unified-global-product-price">
        <span class="flex flex-wrap" data-testid="ugpp-reduced-price">
          <span id="paid-row" class="flex"><span id="now-word" class="f2 green fw7 mr1">Now</span><span class="f6">$</span><span id="paid" class="f2 green fw7" data-testid="ugpp-reduced-price-display">79</span><span>98</span></span>
          <span id="was" class="strike" data-testid="ugpp-was-price"><span>$</span><span>129.00</span></span>
        </span>
      </div>
      <span id="title" data-automation-id="product-title">Midea AutoSense 7 Qt. Air Fryer</span>
      <div><span id="delivery" data-testid="badgeTagComponent"><span>Delivery as soon as tomorrow</span></span></div>`,
    hiddenIds: ["deal-badge", "now-word", "was"],
    keptIds: ["best-seller", "paid-row", "paid", "title", "delivery"],
    inkIds: ["paid"],
  },
  {
    shop: "walmart",
    title: "a sponsored card with Rollback, a struck price and You save",
    bodyHtml: `
      <div><span id="rollback" data-testid="badgeTagComponent"><span><i class="ld ld-Rollback" aria-hidden="true"></i><span><span>Rollback</span></span></span></span></div>
      <div data-automation-id="product-price" data-test-id="gpt-global-product-price">
        <div data-test-id="gpt-price-flex-container">
          <div id="paid" class="black green" aria-hidden="true" data-test-id="gpt-main-price-display"><span id="now-word" class="f2 mr1">Now</span><span class="f6">$</span><span class="f2">59</span><span class="f6">00</span></div>
          <span class="ld_Ec">current price Now $59.00, Was $69.00</span>
          <div id="was" data-test-id="gpt-was-price-container"><span class="strike f6" aria-hidden="true" data-test-id="gpt-was-price-value">$69.00</span></div>
          <span class="ld_Ec">You save $10.00</span>
          <div id="you-save" aria-hidden="true" data-test-id="gpt-dollar-saving-container"><span data-test-id="gpt-savings-badge"><span data-test-id="gpt-you-save-label">You save</span><span data-test-id="gpt-savings-amount">$10.00</span></span></div>
        </div>
      </div>`,
    hiddenIds: ["rollback", "now-word", "was", "you-save"],
    keptIds: ["paid"],
    inkIds: ["paid"],
  },
  {
    shop: "walmart",
    title: "a product page on Rollback, with its colour choices",
    bodyHtml: `
      <section data-dca-ctx="itemPageBadgeModule"><div data-testid="ItemPageBadgeModule2">
        <span id="rollback" data-testid="badgeTagComponent"><span><i class="ld ld-Rollback" aria-hidden="true"></i><span><span>Rollback</span></span></span></span>
        <span id="bought" data-testid="badgeTagComponent"><span>100+ bought since yesterday</span></span>
        <span id="overall-pick" data-testid="badgeTagComponent"><span><span>Overall pick</span><button aria-label="Information"></button></span></span>
      </div></section>
      <section data-dca-ctx="pricingInformation"><div>
        <span class="ld_Ec">Current price is </span>
        <span id="price-wrap" data-testid="price-wrap" style="color:#267A03"><span hidden itemprop="priceCurrency">USD</span><span><span id="paid" itemprop="price" data-seo-id="hero-price">Now $134.00</span></span></span>
        <span id="you-save-spoken" class="ld_Ec"><div>You save $15.00</div></span>
        <div id="was-row"><span class="ld_Ec">was $149.00</span><span aria-hidden="true" data-seo-id="strike-through-price" class="strike">$149.00</span><button aria-label="learn more about strikethrough prices"></button></div>
        <div id="you-save" aria-hidden="true" data-testid="dollar-saving"><span>You save</span><span>$15.00</span></div>
      </div></section>
      <div><div><span id="choice-paid" data-testid="variant-tile-price-text-Red" class="green" aria-hidden="true">$134.00</span><span id="choice-was" class="strike" aria-hidden="true">$149.00</span></div></div>`,
    // "100+ bought since yesterday" is a pressure line (`src/urgency-rules.ts`), hidden since No
    // Sale hides pressure as well as sale framing; it stayed while No Sale hid sale framing alone.
    hiddenIds: ["rollback", "bought", "you-save-spoken", "was-row", "you-save", "choice-was"],
    keptIds: ["overall-pick", "price-wrap", "paid", "choice-paid"],
    inkIds: ["paid", "choice-paid"],
  },
  {
    shop: "target",
    title: "a search card with reg, Sale and a Bestseller marker",
    bodyHtml: `
      <div data-test="container-cdui-item-wrapper"><div id="bestseller" data-test="cdui-marker-v2">Bestseller</div></div>
      <div data-test="container-cdui-item-wrapper">
        <div id="price-line" data-test="text-quill"><span id="paid" data-test="text-quill-insert-0" style="--nds-typography-color: var(--color-text-brand); color: #c00">$39.99</span><span id="reg" data-test="text-quill-insert-1"> reg&nbsp;</span><span id="was" data-test="text-quill-insert-2">$69.99</span></div>
        <div id="sale-line" data-test="text-quill"><span data-test="text-quill-insert-0">Sale</span></div>
      </div>
      <div><div id="plain-line" data-test="text-quill"><span id="plain-paid" data-test="text-quill-insert-0">$24.99</span></div></div>`,
    hiddenIds: ["reg", "was", "sale-line"],
    keptIds: ["bestseller", "price-line", "paid", "plain-line", "plain-paid"],
    inkIds: ["paid"],
  },
  {
    shop: "target",
    title: "a product page with reg, Sale and save (43% off)",
    bodyHtml: `
      <div data-test="@web/Price/PriceFull"><div>
        <span class="h-text-red"><span id="paid" data-test="product-price">$39.99</span></span>
        <span id="reg" data-test="product-regular-price"> reg <span class="h-text-line-through">$69.99</span></span>
        <div><span id="offer" data-test="product-offer-type">Sale&nbsp;</span><span id="savings" data-test="product-savings-amount">save $30.00 (43% off)</span></div>
      </div></div>`,
    hiddenIds: ["reg", "offer", "savings"],
    keptIds: ["paid"],
    inkIds: ["paid"],
  },
  {
    shop: "target",
    title: "the newer product page, with a $30 off marker",
    bodyHtml: `
      <div data-test="price-cdui"><div data-test="price-cdui-row">
        <div data-test="text-quill"><span id="paid" data-test="text-quill-insert-0" style="--nds-typography-color: var(--color-text-brand); color: #c00">$39.99</span><span id="reg" data-test="text-quill-insert-1"> reg&nbsp;</span><span id="was" data-test="text-quill-insert-2">$69.99</span></div>
        <div id="money-off" data-test="cdui-marker"><div data-test="text-quill"><span data-test="text-quill-insert-0">$30 off</span></div></div>
      </div></div>
      <div id="highly-rated" data-test="cdui-marker">Highly rated</div>`,
    hiddenIds: ["reg", "was", "money-off"],
    keptIds: ["paid", "highly-rated"],
    inkIds: ["paid"],
  },
  {
    shop: "bestbuy",
    title: "a card with a struck price and a Trending Deal badge",
    bodyHtml: `
      <div><button id="deal-badge" data-testid="badge-container"><div data-testid="button"><span data-testid="button-label">Trending Deal</span></div></button></div>
      <div><button id="best-selling" data-testid="badge-container"><div data-testid="button"><span data-testid="button-label">Best Selling</span></div></button></div>
      <div id="paid" data-testid="price-block-customer-price"><span>$129.99</span><span aria-hidden="true">$</span><span aria-hidden="true">129</span><span aria-hidden="true">99</span></div>
      <div id="savings" data-testid="price-block-savings"><div data-testid="price-block-regular-price"><div data-testid="price-block-regular-price-message-text" role="text"><span class="sr-only">The price was </span><span><span>$169.99</span></span></div></div></div>`,
    hiddenIds: ["deal-badge", "savings"],
    keptIds: ["best-selling", "paid"],
  },
  {
    shop: "bestbuy",
    title: "a product page with Save $40 and a comparable value",
    bodyHtml: `
      <div id="paid" data-testid="price-block-customer-price"><span>$129.99</span><span aria-hidden="true">$129.99</span></div>
      <div id="savings" data-testid="price-block-savings"><div data-testid="price-block-total-savings"><span data-testid="price-block-total-savings-text">Save $40</span></div><div data-testid="price-block-regular-price"><div role="text"><span class="sr-only">The comparable value is </span><span><span aria-hidden="true">Comp. Value: </span><span>$169.99</span></span></div></div></div>`,
    hiddenIds: ["savings"],
    keptIds: ["paid"],
  },
  {
    shop: "ebay",
    title: "search cards with a previous price, 10% off, NEW LOW PRICE and a volume offer",
    bodyHtml: `
      <div class="su-card-container__header"><span id="share-off" class="signal signal--time-sensitive">10% off</span></div>
      <div class="su-card-container__header"><span id="new-low" class="signal signal--trustworthy">NEW LOW PRICE</span></div>
      <div class="su-item-card__price-container">
        <span id="paid" class="su-styled-text primary bold medium su-item-card__price">$94.14</span>
        <div class="su-item-card__price-accessories"><div id="previous" class="su-item-card__price-accessory"><span class="su-styled-text secondary strikethrough default" aria-label="Previous Price $104.60">$104.60</span></div></div>
      </div>
      <span id="volume-offer" class="su-styled-text">Save up to 15% when you buy more</span>`,
    hiddenIds: ["share-off", "new-low", "previous"],
    keptIds: ["paid", "volume-offer"],
  },
  {
    shop: "ebay",
    title: "a listing with Was and Save (10% off)",
    bodyHtml: `
      <div data-testid="x-price-section"><div data-testid="x-bin-price"><div>
        <div id="paid" data-testid="x-price-primary"><span data-testid="ux-textual-display"><span class="ux-textspans">US $94.14/ea</span></span></div>
        <div data-testid="x-additional-info">
          <div id="was" class="x-additional-info__item--0"><span data-testid="ux-textual-display"><span class="ux-textspans">Was </span><span class="ux-textspans ux-textspans--STRIKETHROUGH">US $104.60</span></span><span data-testid="ux-bubble-help"><button aria-label="What does this price mean?"></button></span></div>
          <div id="save" class="x-additional-info__item--1"><span class="ux-textspans ux-textspans--SECONDARY">Save US $10.46 (10% off)</span></div>
        </div>
      </div></div></div>`,
    hiddenIds: ["was", "save"],
    keptIds: ["paid"],
  },
  {
    shop: "etsy",
    title: "search cards with an original price, with and without a share off",
    bodyHtml: `
      <div class="n-listing-card__price lc-price">
        <p id="paid" class="wt-text-slime lc-price"><span class="wt-screen-reader-only"> Sale Price $80.99 </span><span aria-hidden="true">$80.99</span></p>
        <p id="original" class="wt-text-caption search-collage-promotion-price"><s class="wt-text-strikethrough" aria-hidden="true">$89.99</s><span class="wt-screen-reader-only"> Original Price $89.99 </span></p>
      </div>
      <div class="n-listing-card__price lc-price">
        <p id="paid-two" class="lc-price"><span>$83.99</span></p>
        <p id="original-and-share" class="wt-text-caption search-collage-promotion-price search-collage-original-price"><s class="wt-text-strikethrough" aria-hidden="true">$104.99</s><span class="wt-screen-reader-only"> Original Price $104.99 </span><span><span>(20% off)</span></span></p>
      </div>`,
    hiddenIds: ["original", "original-and-share"],
    keptIds: ["paid", "paid-two"],
    inkIds: ["paid"],
  },
  {
    shop: "etsy",
    title: "a listing with an original price and 50% off",
    bodyHtml: `
      <div id="listing-page-cart">
        <h1 id="title">Winter Soy Candles</h1>
        <div data-selector="price-only" data-buy-box-region="price">
          <p id="paid" class="wt-text-title-larger"><span class="wt-screen-reader-only">Price:</span>$10.95+</p>
          <p id="original" class="wt-text-caption"><span class="wt-screen-reader-only">Original Price:</span><span class="wt-text-strikethrough">$21.90+</span></p>
        </div>
        <div><div><p id="share-off" class="wt-text-title-small wt-sem-text-monetary-value">50% off · Limited time sale</p></div></div>
      </div>`,
    hiddenIds: ["original", "share-off"],
    keptIds: ["title", "paid"],
  },
  {
    shop: "etsy",
    title: "a listing whose share off and Limited time sale are two lines",
    bodyHtml: `
      <div id="listing-page-cart">
        <p id="carts" class="wt-text-title-small wt-sem-text-critical">In 20+ carts</p>
        <div data-buy-box-region="price"><p id="paid" class="wt-text-title-larger"><span class="wt-screen-reader-only">Price:</span>$12.59+</p></div>
        <div class="wt-mb-xs-1 wt-display-flex-xs"><div><p id="share-off" class="wt-text-title-small wt-sem-text-monetary-value">30% off</p></div><span id="discount-and-countdown-separator" class="wt-sem-text-monetary-value">•</span><div id="sale-ending-soon-countdown"><p class="wt-text-title-small wt-sem-text-monetary-value">Limited time sale</p></div></div>
      </div>`,
    hiddenIds: [
      "carts",
      "share-off",
      "discount-and-countdown-separator",
      "sale-ending-soon-countdown",
    ],
    keptIds: ["paid"],
  },
  {
    shop: "etsy",
    title: "a card's photo with a Popular now badge, and one with Bestseller",
    bodyHtml: `
      <a href="/listing/1"><img alt="A mug"><span><clg-signal id="popular">Popular now</clg-signal></span></a>
      <a href="/listing/2"><img alt="A mug"><span><clg-signal id="bestseller">Bestseller</clg-signal></span></a>
      <a id="menu" href="/popular"><span id="menu-words">Popular now</span></a>`,
    hiddenIds: ["popular"],
    keptIds: ["bestseller", "menu", "menu-words"],
  },
  {
    shop: "walmart",
    title: "a colour choice and a sponsored card, as a screen reader hears them",
    bodyHtml: `
      <div data-testid="desktop-variant-label-Sage"><span id="choice-spoken" class="ld_Ec">Sage, $59.00, was $69.00, Condition New</span><div><div><span id="choice-paid" data-testid="variant-tile-price-text-Sage" aria-hidden="true">$59.00</span><span id="choice-was" class="strike" aria-hidden="true">$69.00</span></div></div></div>
      <div data-test-id="gpt-price-flex-container"><div id="paid" aria-hidden="true" data-test-id="gpt-main-price-display"><span class="f2 mr1">Now</span><span>$</span><span>59</span></div><span id="paid-spoken" class="ld_Ec">current price Now $59.00, Was $69.00</span><span id="save-spoken" class="ld_Ec">You save $10.00</span><div id="you-save" aria-hidden="true" data-test-id="gpt-dollar-saving-container">You save $10.00</div></div>`,
    hiddenIds: ["choice-was", "save-spoken", "you-save"],
    keptIds: ["choice-spoken", "choice-paid", "paid", "paid-spoken"],
  },
  {
    shop: "target",
    title: "the older card of a recommendations row, with reg and Sale under the price",
    bodyHtml: `
      <div data-test="@web/Price/PriceAndPromoMinimal"><div><span id="paid" class="h-text-red">$49.99</span></div><div id="reg" data-test="@web/Price/PriceAndPromoMinimal/StrikethroughRegPrice">reg <span class="h-text-line-through" data-test="strikethroughFormattedRegPrice">$69.99</span> <span data-test="strikethroughPriceMessage">Sale</span></div></div>`,
    hiddenIds: ["reg"],
    keptIds: ["paid"],
    inkIds: ["paid"],
  },
  {
    shop: "target",
    title: "a card whose stock and buyer lines are written in two pieces",
    bodyHtml: `
      <div data-test="container-cdui-item-wrapper"><div id="price-line" data-test="text-quill"><span id="paid" data-test="text-quill-insert-0">$49.99</span><span data-test="text-quill-insert-1"> reg&nbsp;</span><span id="was" data-test="text-quill-insert-2">$69.99</span></div></div>
      <div data-test="container-cdui-item-wrapper"><div id="left" data-test="text-quill"><span data-test="text-quill-insert-0">Only 2 left</span><span id="left-store" data-test="text-quill-insert-1"> at Springfield</span></div></div>
      <div id="bought" data-test="cdui-marker-v2"><div data-test="text-quill"><span id="bought-count" data-test="text-quill-insert-0">10k+</span><span data-test="text-quill-insert-1"> bought in last month</span></div></div>
      <div data-test="text-quill"><span id="in-stock" data-test="text-quill-insert-0">In stock</span><span data-test="text-quill-insert-1"> at Springfield</span></div>`,
    hiddenIds: ["was", "left", "left-store", "bought", "bought-count"],
    keptIds: ["price-line", "paid", "in-stock"],
  },
  {
    shop: "target",
    title: "a card that is one link, with buyers and stock inside, beside a menu's Last chance",
    bodyHtml: `
      <a id="card" href="/p/sweater" data-test="content"><div id="paid" data-test="text-quill"><span data-test="text-quill-insert-0">$28.00</span></div>
        <div id="select-sale" data-test="text-quill"><span data-test="text-quill-insert-0">Select items on sale</span></div>
        <div data-test="cdui-marker-v2"><div id="bought" data-test="text-quill"><span data-test="text-quill-insert-0">2k+</span><span data-test="text-quill-insert-1"> bought in last month</span></div></div>
        <div id="left" data-test="text-quill"><span data-test="text-quill-insert-0">Only 3 left</span><span data-test="text-quill-insert-1"> at Springfield</span></div></a>
      <a href="/c/last-chance"><span id="menu">Last chance</span></a>`,
    hiddenIds: ["select-sale", "bought", "left"],
    keptIds: ["card", "paid", "menu"],
  },
  {
    shop: "bestbuy",
    title: "a price with Last Minute Deal over it",
    bodyHtml: `
      <div data-testid="price-block-header"><div id="badge" data-testid="price-block-badging"><span data-testid="price-block-badging-text">Last Minute Deal</span></div></div>
      <div id="paid" data-testid="price-block-customer-price"><span>$21.49</span></div>`,
    hiddenIds: ["badge"],
    keptIds: ["paid"],
  },
  {
    shop: "ebay",
    title: "a listing's price details, its watchers and a carousel card",
    bodyHtml: `
      <div id="list-row" data-testid="ux-labels-values" class="ux-labels-values x-price-transparency__row"><span class="ux-textspans">List price</span><div><span class="ux-textspans ux-textspans--SECONDARY ux-textspans--STRIKETHROUGH">US $84.00</span><span class="ux-textspans">(69% off) -US $58.00</span></div></div>
      <div id="coupon-row" data-testid="ux-labels-values" class="ux-labels-values x-price-transparency__row"><span class="ux-textspans">Discounts</span><span class="ux-textspans">-US $2.08</span></div>
      <div data-testid="ux-labels-values" class="ux-labels-values x-price-transparency__row"><span class="ux-textspans">Estimated total</span><span id="total" class="ux-textspans">US $23.92*</span><div><span id="you-save" class="ux-textspans ux-textspans--POSITIVE">You save: US $60.08</span></div></div>
      <div id="want"><span class="ux-textspans ux-textspans--BOLD">People want this. </span><span class="ux-textspans">263 people are watching this.</span></div>
      <div id="sold-today"><span class="ux-textspans">4 sold today</span></div>
      <div><div><span id="card-paid" role="text">$64.00</span></div><div><span id="card-previous" role="text"><span class="sr-clipped">previous price</span><span class="sh-strikethrough sh-secondary">$129.95</span>&nbsp;<span class="sh-bold sh-secondary">51% off</span></span></div></div>`,
    hiddenIds: ["list-row", "you-save", "want", "sold-today", "card-previous"],
    keptIds: ["coupon-row", "total", "card-paid"],
  },
  {
    shop: "ebay",
    title: "a card of the deals pages",
    bodyHtml: `
      <div class="dne-itemtile-detail"><a href="/itm/1"><h3 id="title" class="dne-itemtile-title">Bose SoundLink Flex Portable Speaker</h3></a>
        <div class="dne-itemtile-price"><span id="paid" itemprop="price" class="first">$74.00</span></div>
        <div id="original" class="dne-itemtile-original-price"><span aria-hidden="true"><span class="itemtile-price-strikethrough">$129.00 </span><span aria-hidden="true" class="itemtile-price-default">| </span><span class="itemtile-price-bold">43% off</span></span><span class="clipped">Previous price: $129.00 43% off</span></div>
        <span id="delivery" class="dne-itemtile-delivery">Free shipping</span><div id="refurbished" class="dne-itemtile-badge">eBay Refurbished</div></div>`,
    hiddenIds: ["original"],
    keptIds: ["title", "paid", "delivery", "refurbished"],
  },
  {
    shop: "ebay",
    title: "cards of a category page, with Was and with a share off",
    bodyHtml: `
      <div class="brwrvr__item-card__signals__body"><div class="bsig brw-signal"><span id="paid" class="textual-display bsig__price bsig__price--displayprice">$289.99</span></div><div id="was" class="bsig brw-signal"><span class="textual-display bsig__generic bsig__previousPrice">Was: <span class="textual-display bsig__generic bsig__previousPrice strikethrough">$1,589.00<span class="textual-display clipped">was - US $1,589.00</span></span></span></div><div id="delivery" class="bsig brw-signal"><span class="textual-display bsig__generic bsig__logisticsCost">Free shipping</span></div></div>
      <div class="brw-product-card__signals__body"><div class="bsig brw-signal"><span id="second-paid" class="textual-display bsig__price bsig__price--displayprice">$209.00</span></div><div id="share-off" class="bsig brw-signal"><span class="textual-display bsig__generic bsig__previousPrice"><span class="textual-display bsig__generic bsig__previousPrice strikethrough">$500.00</span><span class="textual-display bsig__generic bsig__previousPrice bold">|</span><span class="textual-display bsig__generic bsig__previousPrice bold">58% off</span></span></div></div>`,
    hiddenIds: ["was", "share-off"],
    keptIds: ["paid", "delivery", "second-paid"],
  },
  {
    shop: "ebay",
    title: "a listing with a list price and its share off",
    bodyHtml: `
      <div data-testid="x-price-section"><div data-testid="x-bin-price"><div>
        <div id="paid" data-testid="x-price-primary"><span class="ux-textspans">US $74.00</span></div>
        <div data-testid="x-price-transparency"><span id="list" data-testid="ux-textual-display" class="x-price-transparency--discount"><span class="ux-textspans">List price </span><span class="ux-textspans ux-textspans--STRIKETHROUGH">US $159.00</span><span class="ux-textspans">(53% off)</span></span><span id="why" data-testid="ux-bubble-help" class="ux-bubble-help"><button aria-label="What does this price mean?"></button></span><button id="details" data-testid="ux-action">Price details</button></div>
      </div></div></div>`,
    hiddenIds: ["list", "why"],
    keptIds: ["paid", "details"],
  },
  {
    shop: "ebay",
    title: "a card of a seller's store, and a price on a recommendation's photo",
    bodyHtml: `
      <span class="str-item-card__property-block"><span id="paid" class="str-text-span str-item-card__property-displayPrice">$141.00</span><span id="was" class="str-item-card__property-additionalPrice" tabindex="-1"><span class="str-text-span STRIKETHROUGH">$249.00</span></span></span>
      <span class="str-item-card__property-block"><span class="str-text-span str-item-card__property-displayPrice">$20.00</span><span id="best-offer" class="str-item-card__property-additionalPrice"><span class="str-text-span">or Best Offer</span></span></span>
      <div class="su-media__action"><span><ins id="photo-paid" class="font-weight-bold">$114.04</ins><del id="photo-was" class="text-secondary">$120.04</del></span></div>`,
    hiddenIds: ["was", "photo-was"],
    keptIds: ["paid", "best-offer", "photo-paid"],
  },
  {
    shop: "etsy",
    title: "a price badge on a photo of the home page",
    bodyHtml: `
      <p class="listing-card-price-badge"><clg-signal id="badge"><span id="paid"><span class="currency-symbol">$</span><span class="currency-value">3.32</span></span><span id="was" class="wt-text-strikethrough"><span class="currency-symbol">$</span><span class="currency-value">4.14</span></span></clg-signal></p>`,
    hiddenIds: ["was"],
    keptIds: ["badge", "paid"],
  },
  {
    shop: "bestbuy",
    title: "deal tags of a search card that open an explanation",
    bodyHtml: `
      <button id="doorbuster" type="button"><div data-testid="price-block-badging-with-modal"><div data-testid="price-block-badging-row"><span data-testid="price-block-badging-text">Doorbuster</span></div></div></button>
      <div id="paid" data-testid="price-block-customer-price"><span>$479.99</span></div>
      <button id="last-minute" type="button"><div data-testid="price-block-badging-with-modal"><div data-testid="price-block-badging-row"><span data-testid="price-block-badging-text">Last Minute Deal</span></div></div></button>
      <button id="other-tag" type="button"><div data-testid="price-block-badging-with-modal"><span data-testid="price-block-badging-text">Open-Box</span></div></button>
      <button id="offers" type="button">+ 3 offers for you</button>`,
    hiddenIds: ["doorbuster", "last-minute"],
    keptIds: ["paid", "other-tag", "offers"],
  },
];

/**
 * The address a copy is served at in the end-to-end test: on its shop's host, so the manifest's
 * content script for that shop runs on it.
 *
 * @param copyIndex - The copy's place in `SHOP_PAGE_COPIES`.
 * @returns The address.
 */
export function shopPageCopyAddress(copyIndex: number): string {
  const copy = SHOP_PAGE_COPIES[copyIndex];
  if (copy === undefined) {
    throw new RangeError(
      `There is no shop page copy ${copyIndex}: there are ${SHOP_PAGE_COPIES.length}.`,
    );
  }
  const address = `https://${SHOP_HOSTS[copy.shop]}/no-sale-test-copy/${copyIndex}`;
  return address;
}
