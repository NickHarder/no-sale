---
type: Store Listing
title: No Sale's Chrome Web Store listing and privacy practices
description: Every field of the Chrome Web Store listing for No Sale, drafted to the family's brand guide, and the privacy practices tab field by field, ready to paste; the owner approves the words and submits.
tags: [store, release]
status: draft
generated: { by: claude-code/claude-opus-5-6, at: 2026-12-22T21:01:26Z }
sources:
  - id: manifest
    resource: ../../src/manifest.json
    title: The extension's manifest
  - id: privacy-page
    resource: ../../src/privacy.html
    title: The privacy page the extension carries
  - id: user-data-faq
    resource: https://developer.chrome.com/docs/webstore/program-policies/user-data-faq
    title: Chrome Web Store, user data FAQ
---

# Listing

*A draft for the owner's wording, in the family's voice (the Extensions brand guide): one verb-first
summary, then the closing line.*

| Field | Draft |
|---|---|
| Name | No Sale |
| Summary (132 characters at most) | Hides “was” prices and % off on Amazon, Walmart and four more, so you judge the price. Nothing leaves your browser. (115 characters, ending on the family's closing line; the manifest's `description`, word for word[^manifest]) |
| Category | Shopping |
| Language | English |
| Icon | `src/icons/icon-128.png`, drawn from `src/icons/icon.svg` |
| Screenshots (1280x800) | `store/images/screenshot-1-effect.png` (“Is it worth $49.99? That’s the only question.”, the product page with one price), `screenshot-2-before-after.png` (without and with, the cheaper-seller line under the price), `screenshot-3-search.png` (one price on every result), `screenshot-4-control.png` (switched off for one shop, the labels back), `screenshot-5-privacy.png` (four short facts) |
| Small promo tile (440x280) | `store/images/promo-tile-440x280.png`, full bleed in terracotta, as Chrome asks for saturated tiles |
| Marquee promo tile (1400x560) | `store/images/marquee-tile-1400x560.png` |
| Promo video | `store/promo-trailer.mp4` (30 seconds, 1920x1080, music), uploaded to YouTube by the owner; the field takes its YouTube address. `store/promo-video.mp4` (15 seconds, 1280x720, music) is for X and LinkedIn, and `store/promo-short.mp4` (15 seconds, 1080x1920) for Shorts, Reels and TikTok. All three tell one story about one bag: it is 38% off, No Sale hides the discount, is it worth $49.99. The trailer adds why it matters and cites one study on screen: for every $1 added to a “was” price, shoppers paid about 77¢ more (Donald Ngwe, “Fake Discounts Drive Real Revenues in Retail”, Harvard Business School working paper 18-113, from a clothing brand's outlet-store sales) |
| Support URL | https://nickharder.github.io/plot-armor-site/support.html#no-sale, the page the popup's "Report a problem" opens |
| Privacy policy | https://nickharder.github.io/plot-armor-site/no-sale/privacy.html, a copy of `src/privacy.html`[^privacy-page] |

The images are drawn by `node tools/make-store-images.ts` in the family's shared frames
(`tools/store-frames.ts`, the same file in Plot Armor, Plainlink and Stand-In), with Inter pinned in
`store/fonts/` (SIL Open Font License); the videos by `node tools/make-promo-videos.ts`. Every page
shown is a made-up demo page (`store/demo-product.html` and `store/demo-search.html` in the images,
`store/demo-bag.html` in the videos): no shop's look,
name or mark appears, and the listing names the shops only in plain text, to say where it works.

## Description

The “was” price is there to sell to you. No Sale hides it, so you ask one question: is it worth the price?

- Hides the struck-through “was” price, the share saved and the deal badges on product, category and deals pages.
- Shows one plain price on every search result, cards added as you scroll included.
- Hides hurry-up lines: “Only 3 left”, “1K+ bought in past month”, “Selling fast”. Keep them if you like.
- Works on Amazon, Walmart, Target, Best Buy, eBay and Etsy.
- Never changes the price you pay. Coupons, sale banners and offers for buying more stay as the shop shows them.
- On Amazon, says when another seller has the same item new for less than the default seller, with a link to the offers.
- Switches off in one click, everywhere or for one shop alone, and open shop tabs change at once. Alt+Shift+U opens the switch.
- Prints a sale price in the shop's everyday ink, not in red or green.
- Says the plain price to screen readers too.

No Sale runs only on the six shops' pages. It reads a page's short lines inside your browser to
tell a deal badge from a best-seller one, and Amazon's own list of other sellers to compare prices.
It keeps your choices and a few counts in your browser's own storage. It has no account, no analytics and no server. Nothing leaves your browser.

No Sale is an extension by Nick Harder: the web, minus the catch.

# Privacy practices tab

**Single purpose:** No Sale helps the shopper judge a price on its own: it hides sale framing and pressure
(the “was” price, the share saved, deal badges, “Only 3 left”) on shop pages, and on Amazon says when another seller
on the same page has the item new for less.

**Host permissions (the content scripts on the six shops):** The stylesheet and script must run on
the shops' product and search pages to hide the sale framing before it is drawn. They run on
www.amazon.com, www.walmart.com, www.target.com, www.bestbuy.com, www.ebay.com and www.etsy.com and
nowhere else. The script reads the page's short lines, to tell a deal badge from a best-seller one
and find lines like “Only 3 left”, and on Amazon the price and the lowest new offer the page already shows, and sends
nothing anywhere.

**`storage`:** Keeps the shopper's choices (whether the switch is on, the shops it is turned off
for, which hurry-up lines to hide), when it was last turned off, how many times and for how long at
most, and three counts (pages changed, and on Amazon searches and product pages opened from a
search), in the browser only.

**Are you using remote code?** No. All code and rules ship inside the package.

**Data usage:** tick "Website content" only: No Sale reads the short lines and prices of a shop's page, inside the
browser, and Chrome asks that data handled only on the device be disclosed too[^user-data-faq].
Then certify all three: not sold to third parties, not used or transferred for purposes unrelated
to the single purpose, not used for creditworthiness or lending.

# What only the owner can do

- A trademark search for "No Sale".
- Upload the promo trailer to YouTube (unlisted or public) and paste its address.
- Submit in the Chrome Web Store dashboard; the privacy page is already at the address above.

[^manifest]: The extension's manifest
[^privacy-page]: The privacy page the extension carries
[^user-data-faq]: Chrome Web Store, user data FAQ
