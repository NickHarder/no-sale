---
type: Design Review
title: "Zero-context review, 2026-12-13"
description: Five reviewers with no context, one each for the look, ease of use and accessibility, the brand, the words and the live site, read No Sale as built; what was fixed, what comes next, and the calls that are the owner's.
tags: [review, design]
status: draft
generated: { by: claude-code/2.1.340, at: 2026-12-13T09:05:31Z }
---

# What was asked

The owner, on 2026-12-13: "keep coupons visible, hide sponsored savings too and do a zero pass
review context. for ui ux for art for stroy for easability etc".

Five reviewers read No Sale as pull request 7 builds it. None of them had seen how it was made.
Each had only the built extension, screenshots of live Amazon pages with and without it, the
repository to check facts against, and one lens:

- the look of the popup and of Amazon's pages as changed;
- ease of use and accessibility (WCAG 2.2 AA);
- the brand and the store's assets;
- the words a person reads, and the story;
- the live site, hunted for leftovers and harm.

The reviewers changed nothing. Between them they loaded 18 live Amazon pages. Amazon showed its
robot check twice, both times to the accessibility reviewer, who then used the saved pages instead.

Their five reports are kept as they came back: [the look](2026-12-13-zero-context/reports/ui.md),
[ease of use and accessibility](2026-12-13-zero-context/reports/ux.md),
[the brand](2026-12-13-zero-context/reports/art.md), [the words](2026-12-13-zero-context/reports/story.md)
and [the live site](2026-12-13-zero-context/reports/live.md).

Every claim used here was checked against the code, a saved page or a screenshot before it was
acted on. Two were not taken as found:

- The buy box's "Regular Price $199.99" is a price someone pays: the price for anyone who is not a
  Prime member.
- A struck price on a credit-card offer is a call for the owner, not a defect. Both are below.

# The verdicts

- **The look.** On Amazon it mostly works cleanly: nothing flashes, nothing shifts, and the price
  reads first. Three leftovers gave it away, and all three are fixed below. The popup looks like a
  developer's settings form, not a finished product.
- **Ease of use and accessibility.** With a mouse and eyes it does what it says. But a screen
  reader still heard every saving it hid, and Tab stopped on invisible links where the hidden
  pieces had been.
- **The brand.** There is no identity yet: no icon, so Chrome draws a grey "N". Nothing is
  gimmicky either. The name and the plain voice are the assets. It cannot go to the store without
  an icon and a screenshot.
- **The words.** The story lands, and the tone respects the shopper. But the popup says things the
  code does not do: "Every shop", where there is one shop and the choice changes nothing. The
  switch says "On [on]".
- **The live site.** It is safe. In 14 live pages No Sale never hid a price paid, a product, a
  coupon, a unit price or a badge that is not a sale. But it covers only the product page's own
  blocks and carousels and the search results. The browsing-history carousel, a Kindle book's
  price, category pages, brand stores and Today's Deals keep their framing.

All five agree on what should stay:

- the stylesheet that hides before the first paint;
- coupons and non-sale badges left as they are;
- the plain, unpreachy voice;
- nothing on Amazon's pages that says No Sale was there.

# Fixed in this change

Each fix was a test first, seen to fail, then the change. The tests run in happy-dom and, end to
end, in Chromium.

| Fix | What the reviewers saw | The change |
|---|---|---|
| The "ⓘ" under the price | A grey info button left alone on a line under every price that had a "List Price"; it opens "The List Price is…" (look, brand, ease of use, live) | The whole row of the "was" price is hidden: its label, its price, the button and the empty line |
| What a screen reader hears | "List Price: $219.99" in the price block and "List: $88.95" on every search and sponsored card, read out though hidden from sight (ease of use) | Amazon's off-screen copy of each "was" price is hidden with it, as the wireframes' accessibility floor asks. A test reads it in Chromium on every saved page |
| Invisible tab stops | 6 to 18 links per page left empty and nameless around a hidden "-30%", "List:" row or deal badge (ease of use) | Those links are hidden with what they held. A test finds no emptied link, in happy-dom and in Chromium |
| A ragged left edge | Carousel prices pushed in by the space left after a hidden "-10%" (look, ease of use) | The space goes with the percentage |
| The popup's stray rule | A divider under the last section that led to nothing (look, brand, ease of use) | Dividers are drawn between sections |
| A disabled switch that looked live | When the setting cannot be read, the switch stayed black, with a pointer (look) | It is greyed, with no pointer |
| The focus ring in dark mode | 1.9:1 against the dark popup, under WCAG's 3:1 (look, ease of use) | The ring takes the text's own colour |
| The reload hint, unheard | Shown, but never announced to a screen reader (ease of use, WCAG 4.1.3) | It is a live region, in the page before it speaks |
| No keyboard shortcut | The wireframes ask the manifest to suggest one (ease of use) | The manifest suggests Alt+Shift+N; a person can change it at `chrome://extensions/shortcuts`, and on ChromeOS, where the system may already use that key, sets one there |

One guard came out of the work itself. happy-dom, the unit tests' DOM, reads `:has(+ a > b)` as
`:has(+ a)` and a chain of `>` inside `:has()` loosely. So happy-dom matched one draft rule on three
product taglines and another on six sponsored title links, which Chromium did not. A new test caught
both: it fails any rule that hides text other than prices, shares saved, sale labels, deal badges
and their countdowns. The rules are now written so both DOMs read them alike.

# Next, not yet done

These are the same framing the rules already hide, in places no saved page holds yet. Most arrive
after the server's HTML, when the page's scripts run. The page saver keeps only what the server
sends, so it cannot save them.

| Gap | Where the live reviewer saw it |
|---|---|
| The browsing-history carousel (`#rhf`), at the foot of nearly every page | "-21%", "Limited time deal", "List: ~~$189.00~~" on 7 product pages and a search |
| "1% Claimed" on a carousel card | A product page's similar-items carousel; DV-07 waited for a page that shows one |
| A Kindle book's price block | "-83% $4.99 · Print List Price: ~~$28.99~~" |
| A category page's grid (`#dossier-asin-grid`) | The search cards' own markup, outside `.s-main-slot` |
| The audiobook add-on | "Add audiobook for $4.89 ~~$27.70~~" |

**Recommended:**
1. Teach the saver to keep the page as Chromium draws it.
2. Save one page for each gap.
3. Write the rules test first, in one pull request.

# For the owner

The calls below are yours. Each says what the reviewers saw, the options and a recommendation.

1. **What a screen reader says of the price paid.** Amazon gives the price paid to a screen reader
   only inside one sentence: "$19.97 with 90 percent savings". The price's own off-screen text is
   blank. CSS can hide the sentence but cannot shorten it, so hiding it would silence the price
   paid.
   - The one fix is the content script rewriting that sentence from Amazon's own template, which
     reads `{priceToPay}`, and leaving it as sent when the template is missing.
   - This changes DV-01, "No Sale removes or edits nothing of Amazon's".
   - Recommended: yes, for that label alone.
2. **Credit-card offers with a struck price.** For example: "Get $60 off instantly: Pay $0.00
   ~~$59.99~~ upon approval for Amazon Visa", and "Pay ~~$28.88~~ $18.88 for this order". An offer
   changes what you pay if you take the card, as a coupon does. Its struck price is an anchor.
   - (a) Keep the whole offer, as coupons are kept.
   - (b) Hide only the struck price.
   - (c) Hide the offer.
   - Recommended: (b).
3. **Pages No Sale does not touch.** The plan names product pages and search results. Today's
   Deals, brand stores and the grocery storefront are left exactly as Amazon sends them, and so are
   the "Today's Deals" and "Deals & Discounts" links.
   - Recommended:
     - category grids join the next pull request, since they use the search cards' markup;
     - brand stores and the grocery storefront become a later phase;
     - Today's Deals and the deal links stay as they are, since a person goes there for deals.
4. **The non-member price.** "Prime Member Price $19.97" beside "Regular Price $199.99" reads as an
   anchor, but $199.99 is what a non-member pays, and the rules never hide a price paid. It stays,
   unless you see it otherwise.
5. **The popup.**
   - (a) **The switch.** It reads "On [on]" and never says what it switches. Recommended: one fixed
     label naming what it does, with the switch alone showing the state.
   - (b) **The "Where" choice.** It does nothing until a second shop exists. It is in the plan's
     phase 2. Recommended: hide it until then.
   - (c) **The search counts line.** It is your phase 4 measure, shown to every shopper with no
     word of what it is. Recommended: keep it in your build and drop it from the store's.
   - (d) **The switch and open tabs.** It changes no open tab until a reload. Recommended: let it
     reach open tabs at once, since the stylesheet already keys on one attribute; the reload hint
     then goes.
   - (e) **Off at a glance.** Nothing outside the popup says No Sale is off. Recommended: a muted
     icon while off, once there is an icon.
   - (f) **The words.** Three voices are drafted below.
6. **The identity.** Three directions, drawn as drafts. The 16 and 32 px icons still need
   hand-tuning on the pixel grid.
   - **A, plain tag:** a blank price tag; slate, paper and harbour blue. The calmest. The risk is
     that a tag says "coupon".
   - **B, receipt:** the till's slip, one line rung up; indigo and thermal paper. The wittiest, and
     the weakest at 16 px.
   - **C, full stop:** "no sale." in lower case; plum and paper. The most legible small, and the
     furthest from shopping clichés.

   ![Today's stand-in and the three directions at the sizes Chrome shows them](2026-12-13-zero-context/icon-directions-sheet.png)

   ![The popup restyled in each direction, with a real switch and the count set as a figure](2026-12-13-zero-context/popup-directions.png)

   ![The store's small promo tile in each direction, at full and half size](2026-12-13-zero-context/promo-tiles-sheet.png)

   The marks are in `2026-12-13-zero-context/marks/`, as SVG. The store needs a 128 px icon and at
   least one 1280×800 screenshot. Its 440×280 promo tile is optional, but listings without one are
   shown after those with one.
7. **The store's words.** Four short descriptions (132 characters at most), from the words
   reviewer:
   - (122) Hides Amazon.com's "was" prices, % off tags and deal badges, so you see just the price
     and decide if it's worth it to you.
   - (123) See the price, not the discount. Hides "List Price", "-30%" and deal countdowns on
     Amazon.com. You decide if it's worth it.
   - (126) Just the price. Hides the crossed-out "was" price, % off and deal timers on Amazon.com,
     so the saving stops doing the selling.
   - (123) Shop Amazon.com without the "was" price: no List Price, no % off, no deal countdown. Just
     the price. Is it worth it to you?

   Every draft names Amazon.com (US): the manifest's "Amazon's price" lets a shopper in another
   country expect their own store.
8. **The name.** Both the brand and the words reviewers would keep "No Sale": the till's key, and
   "I'm not buying it". It can read as "blocks deals", so they recommend a plain subtitle in the
   store's name field, for example "No Sale: just the price on Amazon.com", and a check of the
   store for an item of the same name.
9. **The way in for someone else.** Today it takes a terminal, a build and Developer mode, and the
   README opens with the kit's material. Recommended, with phase 5: a ready-to-load zip with each
   release, and a README that opens with what No Sale does, a before and after, and "install, then
   pin the icon".

## The popup's words, three voices

| Element | A: plain | B: the maker's voice | C: dry, from the name |
|---|---|---|---|
| Line, on | Hides "was" prices, % off and deal badges on Amazon.com. | Just the price. Is it worth it to you? | The price, without the pitch. |
| Line, off | Off. Amazon's pages show as Amazon sends them. | Paused. The "was" prices are back. | Off. The pitch is back. |
| Switch label | Hide "was" prices | Hide the sale talk | No Sale |
| Time off | Off since 3:14 pm. | Paused since 3:14 pm. | Off since 3:14 pm. |
| Count | Hidden on 37 pages so far. | 37 pages, price only. | 37 pages, no pitch. |
| First run | Nothing hidden yet. Open something on sale at Amazon.com. | Nothing yet. Find something on sale at Amazon.com. | No pitches yet. Open something on sale at Amazon.com. |

The table is the words reviewer's own. The words in the popup stay as they are until you choose.

# Every finding, and where it went

| Lens | Fixed here | Next | Yours | Kept, with the reason |
|---|---|---|---|---|
| The look | The "ⓘ"; the carousel indent; the stray rule; the disabled switch; the dark focus ring | | Store-card struck price; the switch; the popup's layout; one accent colour; the "Where" choice; the counts; an off badge; quotes and case | "Regular Price" stays: a price paid |
| Ease of use and accessibility | Spoken "was" prices on cards and in the price block; emptied links; the "ⓘ"; the reload hint; the shortcut; the focus ring; the indent; the stray rule | | The spoken "with 90 percent savings"; the switch reaching open tabs; seeing the "was" price once; an off badge; the "Where" choice; the switch's name; radio target sizes; the install path | Reloads count again: the metric accepts it (NS-01) |
| The brand | The stray rule; the "ⓘ" | | The icon and its direction; screenshots; the promo tile; one mark and one colour; the switch; the "Where" choice; the counts; quotes; the name's subtitle | |
| The words | | | Every line of the popup, the README's opening, the manifest's description, the store listing, the name | |
| The live site | The "ⓘ" | The browsing-history carousel; "% Claimed"; Kindle's price; the category grid; the audiobook add-on | The spoken "with N percent savings"; the store-card offer; Today's Deals, brand stores, the grocery storefront; the deal links | Nothing harmful was found |
