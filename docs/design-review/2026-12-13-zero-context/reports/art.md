---
type: Review Report
title: "Zero-context review, 2026-12-13: the brand and the store's assets"
description: The the brand and the store's assets reviewer's own report, word for word, as model output; the review weighs it and says what was done.
tags: [review, design]
status: draft
generated: { by: claude-code/2.1.340, at: 2026-12-13T09:05:21Z }
---

# The the brand and the store's assets, as the reviewer wrote it

This is the reviewer's report as it came back, not checked line by line; [the review](../../2026-12-13-zero-context.md) says which findings were verified and what became of each. Paths under `scratch/` were the reviewer's working folder, which was not kept.


## 1. Verdict

- **No identity yet, but nothing gimmicky either.** The extension has no icon (Chrome draws its grey "N" stand-in), no colour of its own, and only system type. It reads as an honest developer build.
- **The name and the voice are the assets.** "No Sale" is short and plain, with a double meaning: the till's NO SALE key, and "no sale" as in "I'm not buying it". The popup's literal sentences already sound like a calm tool. What's missing is a mark and one colour.
- **It can't go to the store yet.** The 128 px icon and at least one 1280x800 screenshot are required, and neither exists. The small promo tile is optional, but listings that have one are ranked first.

## 2. Findings

| Id | Severity | What I found | Evidence | Suggestion | Kind |
|---|---|---|---|---|---|
| ART-1 | blocker (store) | **There is no icon anywhere.** The manifest has no `icons` and no `action.default_icon`, and `chrome.management` reports `icons: null`. Chrome falls back to a grey letter tile in the toolbar, on the extensions page and on the details page, which looks like any other unpacked extension. The store requires a 128x128 PNG inside the ZIP: 96 px of artwork with 16 px of transparent padding. | `dist/manifest.json`; `art/chrome-extensions.png`; `art/chrome-extension-details.png` | Pick a direction from section 3. Add `"icons": {16, 32, 48, 128}` and `"action": {"default_icon": {16, 32}}`. Hand-tune the 16 and 32 px files rather than scaling down the 128. Keep one static icon, the same whether No Sale is on or off. | defect |
| ART-2 | blocker (store) | **There are no store screenshots.** The store needs at least one, at 1280x800 or 640x400, full bleed with square corners, and it downscales all of them to 640x400. The review captures are 1440x1000 whole-browser frames. They show the retailer's header and logo, a sign-in flyout and a delivery-location line. At 640x400 the price, which is the whole point, would be tiny. | `review/shots/*-top.png` | Make three to five shots. (1) Before and after of one product's price block, cropped tight and enlarged. (2) Before and after of a search card. (3) The popup on a plain brand-colour field. (4) The off state ("Off for 2 hours"). Keep the retailer's logo and header out of frame, and say "Not made by Amazon" in the listing text. | defect |
| ART-3 | major | **There is no small promo tile (440x280).** It's optional, but the store says extensions without one "will be shown after extensions that do". Its guidance: no text, saturated colour, fill the whole tile, and it must still read at half size. | store image guidance (developer.chrome.com/docs/webstore/images) | I drafted one tile per direction: `art/svg/tile-a.svg`, `tile-b.svg`, `tile-c.svg`, shown at full and half size in `art/promo-tiles-sheet.png`. The 1400x560 marquee tile can wait; it only matters for being featured. | defect |
| ART-4 | major | **There's no mark and no colour anywhere.** The popup header is bold system text. Its only colour is Chrome's default blue on the radio buttons, which is borrowed, not chosen. A stranger at the listing, or in a crowded toolbar, has nothing to recognise it by. | `shots/popup-fresh-light.png`, `popup-fresh-dark.png` | Choose one mark, one ink colour and one paper colour. Show the mark at 24 px beside the name in the popup. Set `accent-color` to the ink so the radios and the switch are the brand's. Keep system type for running text; it's honest and native. Keep the Canvas-based dark mode, which works well today. | creative call |
| ART-5 | minor | **The switch says the same word twice and looks like a button.** The label on the left reads "On" and the pill on the right reads "on". When on, the filled pill reads as an action button. When off, the outlined pill reads as a disabled button. | `shots/popup-fresh-light.png`, `shots/popup-off.png` | Use one label that states the state ("No Sale is on" / "No Sale is off") and a real track-and-knob switch in the brand ink. Keep `role="switch"`. A mock is in `art/popup-directions.png`. | defect |
| ART-6 | minor | **"Where: Every shop / Amazon alone" offers two choices that do the same thing today.** The manifest only matches `www.amazon.com`, and "Every shop" contradicts the line below it, "No Sale works on amazon.com". To a stranger this reads as unfinished. | `src/popup.html`, `src/settings.ts` ("Amazon is the only one today"), `dist/manifest.json` | Hide the choice until a second shop exists. If it stays, use plainer words ("All shops" / "Only Amazon"). The wording is the maker's call. | defect |
| ART-7 | minor | **Leftovers on the page break the "calm" promise.** On the product pages a lone grey ⓘ is left under the price where "List Price" or "Typical price" used to be. On the Keurig page the store-card line still shows a struck "$129.99". These frames are the natural store screenshots, and a stray glyph reads as breakage. | `art/crop-keurig-with.png`; `shots/ninja-air-fryer-with-top.png`, `earbuds-typical-price-with-top.png`, `keurig-sponsored-with-top.png` | Hide the info button together with its row. Choose screenshot pages where nothing leaks. The rules themselves are for the functional review. | defect |
| ART-8 | polish | **A stray rule hangs under the last visible section.** `section:last-of-type` matches the hidden reload hint, so the count section keeps a bottom border that leads to nothing. | `art/popup-natural-light.png` (bottom edge), `shots/popup-on-after-shopping.png` | Draw the rules as `section + section { border-top: ... }`. Hidden sections are `display: none`, so they then draw nothing. | defect |
| ART-9 | polish | **The quotes are straight.** The popup's lede and the manifest description both use straight quotes ("was"). | `src/popup.html`, `dist/manifest.json` | Use typographic quotes (“was”) in all copy people see. | creative call |
| ART-10 | polish | **The count, the popup's one reward, is set as running text.** The second line ("1 search, 0 product pages opened from one") reads like telemetry to a stranger; it serves the maker's metric. | `shots/popup-off.png` | Set the number large in the ink colour with tabular numerals (`font-variant-numeric: tabular-nums`). For the public build, word the second line for the shopper or keep it for the maker's own build. | creative call |
| ART-11 | minor | **The name works, but it has two risks in the store.** (a) "Sale" sits among coupon and deal extensions, and "No Sale" can be read as "blocks deals". (b) People will search for "list price", "fake discount" or "was price", none of which are in the name. I could not search the store from here for another item called "No Sale". | `dist/manifest.json` name and description (95 of 132 characters) | Keep the name. Let the 132-character summary carry the search words and the disclaimer, for example: *Hides the “was” price, “List Price” and “-30%” on Amazon, so you judge the price on its own. Not made by Amazon.* (112 characters). Check the store for a same-named item before publishing. | creative call |

**Store assets, needed against present:**

| Asset | Size | Required? | Today |
|---|---|---|---|
| Icon in the package | 128x128 (96 artwork + 16 padding); also 16, 32, 48 for Chrome | yes | none |
| Screenshots | 1280x800 or 640x400, 1 to 5 | at least 1 | none usable |
| Small promo tile | 440x280 | optional, affects ranking | none (3 drafts) |
| Marquee promo tile | 1400x560 | only for marquee featuring | none |

## 3. Directions for the maker to choose from

All three:
- use one static icon, never a badge or an on/off variant, in line with the project's own rule for the toolbar icon;
- avoid the retailer's orange, yellow, navy and green;
- avoid red, which is the colour of the discount the product hides.

The fonts named are open-licence (OFL).

**A. Plain tag: "Just the price."**
- **The mark:** a paper price tag with nothing written on it, on a slate-ink tile.
- **Colours:** slate #22313A, paper #F2EEE5, harbour blue #2E5A86 for the promo field.
- **Type:** the wordmark "No Sale" in a plain grotesk semibold (Inter), sentence case.
- **Feel:** the calmest and most literal option; it reads as shopping at once.
- **Risk:** tags are the coupon extensions' cliché, so at a glance it may say "savings", the opposite of the idea. Keep the tag blank, and never add a "%" or "$".
- **Files:** `art/svg/a-plain-tag.svg`, `art/icons/a-plain-tag/icon-{16,32,48,128}.png`, `art/svg/tile-a.svg`.

**B. Receipt: "The price, rung up plain."**
- **The mark:** a slip coming out of the till with one bold line on it, the total. It nods to the register's NO SALE key, which opens the drawer without ringing anything up.
- **Colours:** indigo #3D3A9A, thermal paper #FBF9F3, carbon #1D1D1F.
- **Type:** the wordmark NO SALE in spaced capitals in a monospaced face (JetBrains Mono), like a till printout. The popup's counts could read like receipt lines.
- **Feel:** warm, a little witty, and the story most easily owned.
- **Risks:**
  - At 16 px it reads as a generic document icon (see the 4x zoom in the sheet).
  - The till-key reference is lost on many shoppers.
  - If the receipt joke spreads to every surface, it becomes a gimmick.
- **Files:** `art/svg/b-receipt.svg`, `art/icons/b-receipt/icon-{16,32,48,128}.png`, `art/svg/tile-b.svg`.

**C. Full stop: "The price. Full stop."**
- **The mark:** a lower-case n and a full stop, in paper on plum: nothing comes after the price.
- **Colours:** plum #4A2346, paper #F6F1EA, mauve #B98AA6 as the secondary.
- **Type:** the wordmark "no sale." in a tight, bold display grotesk (Inter Display). The full stop becomes the system's one device.
- **Feel:** the most confident option and the most legible at 16 px, on light and dark toolbars. It is also the furthest from shopping clichés.
- **Risks:**
  - A letter on a tile is exactly what Chrome's stand-in looks like, so the colour, the lower case and the dot must carry the difference.
  - The mark says nothing about prices until the line is read.
- **Files:** `art/svg/c-full-stop.svg`, `art/icons/c-full-stop/icon-{16,32,48,128}.png`, `art/svg/tile-c.svg`.

**Comparison sheets** (all under `scratch/art/`):
- `icon-directions-sheet.png`: today's stand-in against A, B and C, at 128 (store), 48 (extensions page) and 16/32 in light and dark toolbars, plus the 16 px file at 4x.
- `promo-tiles-sheet.png`: the three 440x280 tiles at full and half size.
- `popup-directions.png`: the popup restyled in each direction. It uses the same copy, with a real switch, the count set as a figure and no stray rule.
- Evidence I captured: `chrome-extensions.png`, `chrome-extension-details.png`, `popup-natural-light.png`, `popup-natural-dark.png`, `crop-keurig-with.png`.
- The scripts that rendered them: `render-icons.mjs`, `render-page.mjs`, `ext-page.mjs`, `sheet.html`, `tiles.html`, `popup-mock.html`.

The drafts are starting points, not finished artwork: the 16 and 32 px files still need hand-hinting on the pixel grid. Nothing under `/home/user/no-sale` was changed.
