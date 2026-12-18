---
type: Store Listing
title: No Sale's Chrome Web Store listing and privacy practices
description: Every field of the Chrome Web Store listing for No Sale, drafted to the family's brand guide, and the privacy practices tab field by field, ready to paste; the owner approves the words and submits.
tags: [store, release]
status: draft
generated: { by: claude-code/claude-opus-5-5, at: 2026-12-18T05:39:36Z }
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
| Summary (132 characters at most) | Hides “was” prices and savings on Amazon, Walmart, Target, Best Buy, eBay and Etsy. Nothing leaves your browser. (112 characters; the manifest's `description`, word for word[^manifest]) |
| Category | Shopping |
| Language | English |
| Icon | `src/icons/icon-128.png`, drawn from `src/icons/icon.svg` |
| Screenshots (1280x800) | `store/images/screenshot-1-effect.png` (search results, one price each), `screenshot-2-before-after.png`, `screenshot-3-popup.png`, `screenshot-4-control.png` (switched off, the labels back), `screenshot-5-privacy.png` |
| Small promo tile (440x280) | `store/images/promo-tile-440x280.png` |
| Marquee promo tile (1400x560) | `store/images/marquee-tile-1400x560.png` |
| Promo video | `store/promo-trailer.mp4` (40 seconds, 1920x1080, music), uploaded to YouTube by the owner; the field takes its YouTube address. `store/promo-video.mp4` (19 seconds, silent) is for social posts |
| Support URL | https://nickharder.github.io/plot-armor-site/support.html#no-sale, the page the popup's "Report a problem" opens |
| Privacy policy | https://nickharder.github.io/plot-armor-site/no-sale/privacy.html, a copy of `src/privacy.html`[^privacy-page] |

The images are drawn by `node tools/make-store-images.ts` in the family's shared frames
(`tools/store-frames.ts`, the same file in Plot Armor and Plainlink), with Inter pinned in
`store/fonts/` (SIL Open Font License); the videos by `node tools/make-promo-videos.ts`. Every page
shown is a made-up demo page (`store/demo-product.html`, `store/demo-search.html`): no shop's look,
name or mark appears, and the listing names the shops only in plain text, to say where it works.

## Description

Hides “was” prices and savings, so you judge the price on its own.

- Hides the struck-through “was” price, the share saved and the deal badges on product pages.
- Shows one plain price on every search result, cards added as you scroll included.
- Works on Amazon, Walmart, Target, Best Buy, eBay and Etsy.
- Leaves the price you pay, coupons and offers for buying more exactly as the shop shows them.
- Switches off in one click, or with Alt+Shift+N, and open shop tabs change at once.

No Sale runs only on the six shops' pages. It reads a page's badges inside your browser to tell a
deal badge from a best-seller one, and keeps a switch and three counts in your browser's own
storage. It has no account, no analytics and no server. Nothing leaves your browser.

# Privacy practices tab

**Single purpose:** No Sale hides sale framing (the “was” price, the share saved and deal badges) on
shop pages, so the shopper judges the price on its own.

**Host permissions (the content scripts on the six shops):** The stylesheet and script must run on
the shops' product and search pages to hide the sale framing before it is drawn. They run on
www.amazon.com, www.walmart.com, www.target.com, www.bestbuy.com, www.ebay.com and www.etsy.com and
nowhere else. The script reads only the words of the shop's badges, to tell a deal badge from a
best-seller one, and sends nothing anywhere.

**`storage`:** Keeps whether the switch is on, when it was last turned off, and three counts
(pages changed, searches, product pages opened from a search), in the browser only.

**Are you using remote code?** No. All code and rules ship inside the package.

**Data usage:** tick "Website content" only: No Sale reads the words of a shop's badges, inside the
browser, and Chrome asks that data handled only on the device be disclosed too[^user-data-faq].
Then certify all three: not sold to third parties, not used or transferred for purposes unrelated
to the single purpose, not used for creditworthiness or lending.

# What only the owner can do

- Register the Chrome Web Store developer account and pay its fee.
- A trademark search for "No Sale".
- Upload the promo trailer to YouTube (unlisted or public) and paste its address.
- Publish the privacy page at the address above (the site's pull request adds it) and submit.

[^manifest]: The extension's manifest
[^privacy-page]: The privacy page the extension carries
[^user-data-faq]: Chrome Web Store, user data FAQ
