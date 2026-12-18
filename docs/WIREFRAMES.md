---
type: Wireframes
title: "No Sale: the screens a shopper sees"
description: The three screens No Sale touches, an Amazon product page and an Amazon search page as it leaves them and its toolbar popup, drawn low-fidelity in text with their elements, their states, the flow between them and the UX rules the build keeps.
tags: [product, design]
status: draft
generated: { by: claude-code/claude-opus-5-5, at: 2026-12-17T20:09:20Z }
sources:
  - id: users
    resource: /USERS.md
    title: The users
  - id: plan
    resource: /PLAN.md
    title: The plan
  - id: problem
    resource: /PROBLEM.md
    title: The problem
  - id: audit
    resource: /AUDIT.md
    title: The audit
  - id: architecture
    resource: /audit/architecture.md
    title: "Audit: architecture"
  - id: data-quality
    resource: /audit/data-quality.md
    title: "Audit: data quality"
  - id: performance
    resource: /audit/performance.md
    title: "Audit: performance"
  - id: security
    resource: /audit/security.md
    title: "Audit: security"
  - id: compliance
    resource: /audit/compliance.md
    title: "Audit: compliance"
---

# No Sale: the screens a shopper sees

No Sale touches three screens: an Amazon product page and an Amazon search page, each as the
extension leaves it, and its own popup in Chrome's toolbar. On Amazon's two pages it draws
nothing: it hides the framing around a price and leaves the rest as Amazon sent it, because the
extension never says there is a sale.[^plan] Each screen serves a use case of
[the users](/USERS.md), and all of them the one problem, [PS-01](/PROBLEM.md).

## How to read this

- **Low fidelity, on purpose.** Each drawing is text in a fenced block: what is on the screen and
  where, each element numbered, with one line on it below. No colour, type, size or icon is
  decided here. The look is the owner's, judged on the review page, and the popup's words and
  look are the owner's creative call in the plan's phase 2.[^plan]
- **Two of the three screens are Amazon's.** Their layout is drawn roughly, from the audit's
  saved pages; No Sale moves nothing on them. Each element line says whether the element is
  Amazon's, left as sent, or what No Sale hides from it, and from which phase.
- **The numbers in a drawing are placeholders,** except $23.98, the price paid on the audit's
  product-3: earbuds set beside a "Typical price" of $299.99 and "-92%".[^data-quality]
- **A call this draft took where the users and the plan are silent ends with `(guess)`:** an
  order, a default, a wording. Every one is listed under "Open to the owner" at the end. Nothing
  here changes what [the users](/USERS.md) say.
- **Ids:** `SC-` a screen, defined by its heading here; the personas, anti-personas, moments and
  use cases as [the users](/USERS.md) define them; the findings as [the audit](/AUDIT.md) does.

## Design constraints

| Constraint, from the users | What it means on screen | Cited |
|---|---|---|
| **Device and setting:** Chrome on a computer, Amazon's US store; at a desk by day, at home on a laptop in the evening, tired | Desktop widths only, as Amazon lays them out; no phone layout, since Amazon's app is out of an extension's reach; the popup fits Chrome's popup window | P-01, P-02[^users] |
| **Interruptions:** messages, the household, other work; the page's own countdown and "% claimed" bar | No screen asks the shopper to remember a state: the popup says itself whether No Sale is off, and for how long | P-01, UC-04 |
| **Latency ceiling:** none of the framing on screen at any moment, the first paint included; no page slower to show than without No Sale | The framing is hidden by the manifest's stylesheet before the page is built, so no screen ever shows it and then takes it away; No Sale puts no spinner, placeholder or wait on a page; the popup draws as it opens, with nothing to fetch | P-01, UC-01, UC-02, UC-03, UC-04, PERF-01, ARCH-04[^performance][^architecture] |
| **Never shown to P-01:** the "was" price under any label, in every copy of the price block and in the size and colour choices; the amount or share saved; from phase 3, deal badges, countdowns, "% claimed" bars and coupon savings; from phase 4, the same on search cards; anything from No Sale on a sale page that says a sale was there | Hidden whole, before the first paint, in every copy; nothing of No Sale's on Amazon's pages at all | P-01, ARCH-02 |
| **Never shown to P-02:** everything on P-01's list; anything that suggests No Sale is Amazon's; a request for an account, an email address or a rating | The popup carries No Sale's name and no Amazon mark, and asks for nothing | P-02, CMP-02[^compliance] |
| **Never shown to P-03:** what the owner looked at | The popup shows a count and the switch, never a page, a product, a price or a time | P-03, SEC-01[^security] |
| **A screen reader** must not say the "was" price either | The whole element is hidden, its screen reader's copy with it | P-01, DQ-02[^data-quality] |
| **Trust posture:** the owner does not believe Amazon's "Typical price" and is pulled by it anyway; a page left as Amazon's is an acceptable "I don't know"; a price that looks wrong sends them to Amazon's own page; one price hidden or changed and they remove No Sale. P-02 is warier | No Sale gives no answer of its own about a price: the only price on the page is Amazon's own element, untouched. A page it does not recognise is left as Amazon sent it and is not marked, since a mark would say a sale was there. The way to Amazon's own page is the popup's switch | P-01, P-02, the plan's invariants[^plan] |
| **The miss accepted:** a sale left showing on up to one sale page in ten, the price paid never touched | Every rule fails open: where No Sale is unsure, Amazon's page is shown as sent | P-01 |

## Screens

### SC-01: An Amazon product page, as No Sale leaves it

**Serves:** UC-01, UC-02

**Moment:** A sale on the product page (UC-01, from phase 1, the tracer bullet); A deal with a
clock on it (UC-02, from phase 3). Seen by P-01, who acts on it; by P-02 once installed; and by
P-03 now and then, who acts on it without knowing No Sale is there.[^users]

**Entry:** a link to an Amazon product page, from a chat, an article or an email; a card of SC-02
or of Amazon's own carousels; a deal link at lunch; the reload after the switch of SC-03. No Sale
adds no way in of its own.

```
+--------------------------------------------------------------------------------------------+
| [1] <- ->  amazon.com/dp/...                        ( No Sale's icon )                     |
+--------------------------------------------------------------------------------------------+
| +--------------+  [2] Wireless earbuds, Bluetooth 5.3           | [8] $23.98               |
| |              |      stars, ratings                            |                          |
| |  [3] photos  |  [4] Amazon's Choice                           | [9] FREE delivery        |
| |              |                                                |     Thursday             |
| +--------------+  [5] $23.98                                    |                          |
|                                                                 | [10] [ Add to Cart ]     |
|                   [6] ( coupon line, if the page has one:       |      [ Buy Now     ]     |
|                         the owner's call at phase 3 )           |                          |
|                                                                 | [11] > Used  (closed)    |
|                   [7] Colour: [ Black $23.98 ] [ White $23.98 ] |                          |
+--------------------------------------------------------------------------------------------+
| [12] Products related to this item                                                         |
|      [ card $29.95 ]   [ card $19.97 ]   [ card $59.99 ]   [ card $89.98 ]                 |
+--------------------------------------------------------------------------------------------+
```

- [1] Chrome's toolbar, with No Sale's icon: the same icon on every page, sale or not, and
  whether No Sale is on or off; never a badge, a count or a colour (guess). Clicked, it opens
  SC-03.
- [2] The product's title, stars and ratings: Amazon's, untouched.
- [3] The photos: Amazon's, untouched.
- [4] A badge that is not a sale, such as "Amazon's Choice": stays. From phase 3, a deal badge in
  its place is hidden, with the countdown and the "% claimed" bar under it. Which badges count as
  sale framing is the owner's call at phase 3; the draft hides "Limited time deal", "Deal of the
  Day", "Holiday deal" and "Deal selling fast", and keeps "Amazon's Choice", "Overall Pick" and
  "#1 Best Seller" (guess).
- [5] The price paid, `.priceToPay`, exactly as Amazon shows it: the only price in the block, with
  nothing beside it. Its "was" price (`.basisPrice`, labelled "List Price:", "Typical price:" or
  "Was") and its share or amount saved (`.savingsPercentage`, "-92%", "Save $X (23%)") are hidden
  whole, before the first paint. No Sale never hides, moves, restyles or re-draws the price
  paid.[^architecture]
- [6] The coupon line, where the page has one, drawn as a slot and not decided. The plan's phase 3
  hides coupon savings; UC-02 leaves to the owner whether a coupon is framing or part of the
  price, since clipping it lowers what the shopper pays; the audit's pages hold no product page
  with a coupon (DQ-05). The draft leaves it as Amazon shows it until phase 3's saved coupon page
  shows how its line is built, as the users' open item 4 recommends (guess).
- [7] The size and colour choices, each with its own price paid: Amazon's; their struck-through
  prices are hidden from phase 1 (ARCH-02). Picking one makes Amazon redraw the price block, and
  the redrawn block shows no framing either; phase 3's end-to-end test holds it (PERF-02).
- [8] The price paid again, where Amazon draws a second copy of the block: the same rule as [5],
  on every copy, never only the first (ARCH-02); its place in the drawing is rough, being
  Amazon's layout.
- [9] The delivery date: Amazon's, untouched.
- [10] Add to Cart and Buy Now: Amazon's, untouched at every phase; acted on, they lead to
  Amazon's cart and checkout, where No Sale does nothing.
- [11] The "Used" row, closed until the shopper opens it: its copy of the block then shows the
  price paid alone, its framing hidden as [5]'s is (ARCH-02); its place in the drawing is rough.
- [12] Amazon's carousels of other products ("Products related to this item", "Customers also
  bought"): each card keeps its price paid, and its struck-through price is hidden from phase 1;
  its label ("List:") and its deal badge stay until phase 4 hides the row that holds both, as the
  audit's ARCH-07 says. Clicked, a card opens SC-01 for that product.

**Empty:** a product page with no sale has nothing to hide and comes out exactly as Amazon sent
it, as the plan's first wrong-answer test holds;[^plan] the count does not move, since the page
was not changed (guess). A product with no price of its own ("See all buying options", out of
stock) is Amazon's, untouched.

**Loading:** Amazon draws the page as it always does; No Sale adds no wait, spinner or placeholder,
and no page is slower to show than without it. The price block appears with the price paid alone
from its first paint: the manifest's stylesheet hides the framing before the page is built, so it
is never on screen and then taken away ([PERF-01](/audit/performance.md),
[ARCH-04](/audit/architecture.md)). The same holds for the "Used" row when it opens and for the
block Amazon redraws after a size or colour is picked.

**Error:** No Sale writes no words on this page, so an error reads as Amazon's own page. If Amazon
renames a class, or the extension does not run, the block shows its "was" price and savings as
Amazon sent them: a miss, never a failure. A block whose price paid is not found is left whole,
framing included, so the price paid is never the thing hidden.[^plan] Amazon slow or down shows
Amazon's own loading or error page, untouched: the stylesheet ships in the package and waits on
nothing. A count that cannot be written misses one page, and the page is changed all the same
(guess). A price that looks wrong to the shopper leads to SC-03.

**Refused:** AP-01, who wants the saving, sees the price alone: no setting, hover or click brings
the saving back here, and the only way to Amazon's framing is the switch of SC-03, which shows
Amazon's whole page. AP-02, who wants to be stopped, sees the price paid, Add to Cart and Buy Now
as Amazon draws them, at every phase: nothing is held back or slowed. AP-03 sees nothing
different: what they want is refused in the code, with no permission beyond Amazon's pages and
nothing sent.[^users]

**Never here:** for P-01, as [the users](/USERS.md) say: the "was" price under any label ("List
Price:", "Typical price:", "Was"), in every copy of the price block, in the "Used" row and in the
size and colour choices; the amount or share saved; from phase 3, deal badges, countdowns, "%
claimed" bars and coupon savings (UC-02 leaves open whether a coupon is framing: see [6]);
anything from No Sale that says a sale was there; and none of it said by a screen reader. For
P-02, besides: anything that suggests No Sale is Amazon's. For P-03: nothing of what the owner
looked at.

### SC-02: An Amazon search page, as No Sale leaves it

**Serves:** UC-03

**Moment:** A page of search results, from phase 4. Seen by P-01, who acts on it, and by P-02 once
installed.[^users]

**Entry:** Amazon's search box on any Amazon page; a link to a search; back from SC-01; the reload
after the switch of SC-03.

```
+-----------------------------------------------------------------------------------------+
| [1] <- ->  amazon.com/s?k=air+fryer                ( No Sale's icon )                   |
+-----------------------------------------------------------------------------------------+
| [2] [ air fryer                          ] [ Search ]                                   |
| [3] Sort by: Featured v     Filters: brand, price, delivery                             |
+-----------------------------+-----------------------------+-----------------------------+
| [4] Sponsored               | [6] Overall Pick            |                             |
| [5] photo                   | [5] photo                   | [5] photo                   |
|     Air fryer, 6 qt         |     Air fryer, 5 qt         |     Air fryer, 4 qt         |
|     stars, ratings          |     stars, ratings          |     stars, ratings          |
| [7] $89.99                  | [7] $59.99                  | [7] $119.99                 |
| [8] List: $119.99 (struck)  |                             | [9] ( coupon, if any:       |
|                             |                             |       the owner's call )    |
| [10] FREE delivery Thu      | [10] FREE delivery Fri      | [10] FREE delivery Thu      |
|      [ Add to cart ]        |      [ Add to cart ]        |      [ Add to cart ]        |
+-----------------------------+-----------------------------+-----------------------------+
| [11] More cards as the page scrolls, and the carousels between them:                    |
|      each card keeps its price paid, as Amazon draws it                                 |
+-----------------------------------------------------------------------------------------+
```

- [1] Chrome's toolbar, with No Sale's icon: as on SC-01, the same on every page. Clicked, it
  opens SC-03.
- [2] Amazon's search box, with the shopper's words: untouched.
- [3] Amazon's sort and filters, its sort by price among them: untouched. No Sale never reorders,
  removes or adds a card (UC-03).
- [4] A sponsored card's "Sponsored" label: stays.
- [5] Each card's photo, title, stars and ratings: Amazon's, untouched. Clicked, the card opens
  SC-01.
- [6] A badge that is not a sale, such as "Overall Pick": stays ([DQ-04](/audit/data-quality.md)).
  A deal badge in the same place, such as "Holiday deal" or "Deal selling fast", is hidden before
  the card is drawn.
- [7] Each card's price paid, exactly as Amazon shows it: the only price left on a card that had a
  sale. The row that holds its struck-through price and the label before it ("List:",
  "Typical:", "Typical price:") is hidden whole, so no label is left without its price, and its
  percentage saved goes with it (ARCH-07).[^architecture]
- [8] A sponsored card's struck-through price, drawn as the plan's phase 4 test has it: "a
  sponsored card and a card with no sale are left as they were".[^plan] The users' open item 5
  recommends hiding the framing on every card and keeping the "Sponsored" label, and the draft
  recommends the same, which would change the plan's test through the architecture's deviation
  register (guess).
- [9] A coupon on a card ("Save 20% with coupon"), where there is one: the same open call as [6]
  of SC-01 (guess).
- [10] Each card's delivery line and its Add to cart: Amazon's, untouched.
- [11] The cards Amazon adds as the page scrolls, and the carousels between the results: the same
  rules, card by card, each card drawn without its framing as it appears (UC-03).

**Empty:** a search where no card is on sale comes out exactly as Amazon sent it, and a search with
no results shows Amazon's own words, untouched; the count does not move (guess).

**Loading:** Amazon's results draw as they come, and No Sale adds no wait or placeholder. Each card
appears with its price paid alone, on the first screen and on the cards loaded as the page
scrolls, never with its framing first (UC-03, PERF-01).

**Error:** as on SC-01, No Sale writes no words here. If Amazon changes its cards' markup, they
keep their framing as Amazon sent it: a miss. A card whose price paid is not found is left whole,
its label and struck-through price included, so a label is never left alone. Amazon slow or down
shows Amazon's own page.

**Refused:** AP-01 sees every card with its price alone, in Amazon's order, with no sort by the
saving and nothing that says which cards had a sale; the only way back to the framing is the
switch of SC-03. AP-02 sees every card and every price Amazon shows, none removed or held back.

**Never here:** for P-01 and P-02, as [the users](/USERS.md) say, the product page's framing on
search cards: on any card, on the first screen or loaded on scroll, a struck-through price or its
label ("List:", "Typical:", "Typical price:"), a percentage saved, a deal badge; and anything of
No Sale's that says which cards had a sale. The sponsored card of [8] is the open exception.

### SC-03: The toolbar popup

**Serves:** UC-04

**Moment:** A price that looks wrong; The kill date; from phase 2. Seen by P-01, who acts on it; by
P-02 once installed; and by P-03, who can open it, read the count and turn the switch, since No
Sale acts for the Chrome profile and not for a person.[^users]

**Entry:** No Sale's icon in Chrome's toolbar, [1] of SC-01 and SC-02, from any tab; pinned there
by the shopper, or under Chrome's extensions menu until it is. It never opens on its own.

The drawing shows the popup switched on, left, and switched off, right.

```
                       [1] ( icon )                            [1] ( icon )
+----------------------------------+    +----------------------------------+
| [2] No Sale                      |    | [2] No Sale                      |
|     Amazon prices, without the   |    |     Amazon prices, without the   |
|     discount.                    |    |     discount.                    |
+----------------------------------+    +----------------------------------+
| [3] Hide discounts    [ On  ]    |    | [3] Hide discounts    [ Off ]    |
|                                  |    | [4] Off for 2 days, 3 hours.     |
+----------------------------------+    +----------------------------------+
| [6] 37 pages changed             |    | [6] 37 pages changed             |
+----------------------------------+    +----------------------------------+
| [7] Discounts are hidden on      |    | [7] Discounts are showing on     |
|     Amazon again.                |    |     Amazon now.                  |
+----------------------------------+    +----------------------------------+
| [8] Privacy  How it works  Report |    | [8] Privacy  How it works  Report |
+----------------------------------+    +----------------------------------+
```

- [1] No Sale's icon in Chrome's toolbar, which the popup opens from: the same icon on and off,
  a white price tag with its percent-off struck out, on the family's terracotta rounded square
  (`src/icons/`).
- [2] The name, "No Sale", and one line on what it does: "Amazon prices, without the discount."
  (guess). No Amazon mark ([CMP-02](/audit/compliance.md)).
- [3] The switch, labelled "Hide discounts", "On" or "Off" in words, read from and written to `chrome.storage.local`, never
  the page's own storage ([SEC-04](/audit/security.md)). Acted on, it turns No Sale off or on
  where [5] says, at once on open Amazon tabs as well as from the next page load (UC-04); while
  off, the toolbar icon carries an "off" badge.
- [4] How long No Sale has been off, shown only while it is off: "Off for 2 days, 3 hours.",
  counted from the time the switch was turned off, which is kept with the switch (UC-04). It is
  the only reminder: the popup never speaks first.
- [5] Where the switch applies: every shop, or Amazon alone, as the plan and UC-04 say. No Sale
  works on Amazon alone today, so the two do the same until a second shop is added; the choice
  is kept in the setting but hidden from the popup until a second shop makes it mean something
  (guess).
- [6] How many pages No Sale has changed, the count kept in `chrome.storage.local`: one number,
  with no list of which pages, no money and no trend (UC-04). Phase 4's search counts are kept
  for the signal but no longer shown: the owner's "do it all" of 2026-12-17 took them off the
  popup, and [5]'s hidden markup with them.
- [7] After the switch is changed, and only then, what changed: "Discounts are showing on Amazon
  now." or "Discounts are hidden on Amazon again." (guess). Open tabs follow the switch, so no
  reload is asked for.
- [8] Links to the privacy page, to the welcome page, which opens on install, and to "Report a problem" on the public support page (plot-armor-site), since this repository is private.

**Empty:** the first time it opens, nothing has been changed yet: the switch is on, and [6] reads
"No pages changed yet." (guess).

**Loading:** nothing to fetch. The popup reads the switch and the count from
`chrome.storage.local` as it opens and draws them in its first frame; until the read answers,
[3] and [6] are drawn empty, never in a guessed position (guess).

**Error:** the setting cannot be read: [3] is drawn disabled and the popup says "Couldn't read the
setting, so pages are still changed. Reopen to retry." The switch cannot be written: it goes back
where it was, and the popup says "Couldn't save. Still on. Try again." (or "Still off"). The count
cannot be read: [6] says "Count unavailable."
(guess, each; what a page does when the switch cannot be read is the architecture's to confirm).

**Refused:** AP-01 finds no setting that shows the saving, on hover or anywhere: the only way to
Amazon's framing is Off, which shows Amazon's whole page, as sent. AP-03 finds no sign-in, no
account, no link out, no request for a rating and nothing to share. P-03, who is not refused, sees
a switch and a number and nothing of the owner's shopping.

**Never here:** which pages No Sale changed, or their products, prices and times; money "saved" or
"not spent"; a badge or a count on the icon; a nudge to turn it back on; for P-02, a request for an
account, an email address or a rating, and anything that suggests No Sale is Amazon's; for P-03,
what the owner looked at.

## The flow

The three screens and every way from one to the next. A shopper reaches SC-01 and SC-02 from
Amazon and the web, as they do today; No Sale adds no way in of its own.

```mermaid
flowchart LR
    SC_02["SC-02: An Amazon search page, as No Sale leaves it"]
    SC_01["SC-01: An Amazon product page, as No Sale leaves it"]
    SC_03["SC-03: The toolbar popup"]
    SC_02 -->|"opens a card"| SC_01
    SC_01 -->|"back to the results"| SC_02
    SC_01 -->|"picks a size or colour, or opens a related product"| SC_01
    SC_01 -->|"clicks No Sale's icon"| SC_03
    SC_02 -->|"clicks No Sale's icon"| SC_03
    SC_03 -->|"turns the switch, reloads the product page"| SC_01
    SC_03 -->|"turns the switch, reloads the search page"| SC_02
```

## UX rules the build keeps

### What No Sale does to a page

1. **Nothing of No Sale's on a page.** No badge, count, colour, banner, tooltip, outline or word
   on any Amazon page, and the toolbar icon never changes with the page: each would say there is a
   sale.[^plan]
2. **Nothing shown and then taken away.** The framing is hidden by the manifest's stylesheet
   before the first paint, and the end-to-end test checks the first paint, not only the page after
   a script (PERF-01, ARCH-04).[^performance] A thing only a script can tell apart, such as a badge
   known only by its text, is held hidden by the stylesheet until the script has read it, and
   shown again if it is not a sale, so a deal badge never flashes; the price paid is never held
   (guess).
3. **Hidden means gone, whole.** The label goes with its price, and both copies go together
   (DQ-02); nothing is greyed, blurred, struck through again or left as a blank of the same size,
   since each of those still says a sale was there.
4. **Every copy.** Every match on the page, the hidden "Used" row, the size and colour choices and
   the carousels (ARCH-02); the block Amazon redraws after a size or colour is picked, and the
   cards loaded as a search page scrolls, as each appears.
5. **The price paid is Amazon's own element,** read from `.priceToPay` alone (DQ-03): never
   hidden, moved, restyled, re-drawn, or changed by a digit.
6. **Fail open.** A page, block or card No Sale does not recognise, or whose price paid it does not
   find, is left exactly as Amazon sent it, framing and all; a label is never left without its
   price.[^plan]
7. **The buy controls are Amazon's.** The size and colour choices, Add to Cart, Buy Now, the cart
   and checkout are never touched, and no card, row or product is reordered, removed or added.

### The accessibility floor

1. **Every action by keyboard.** The popup opens from the keyboard through Chrome's toolbar, and
   the manifest suggests a shortcut for it (guess). Inside, Tab reaches the switch and then the
   choice of where; Space turns the switch, the arrow keys move the choice, and Escape closes the
   popup.
2. **State in words, not in colour alone.** The switch says "On" or "Off", and a screen reader
   hears the switch's name and its state.
3. **Readable by a tired reader in the evening.** The popup's text is at least 14 px at Chrome's
   default zoom and follows the browser's zoom; every text has a contrast of at least 4.5:1
   against its background, the WCAG 2.2 AA level (guess, the numbers).
4. **Amazon's pages lose nothing a shopper uses.** A hidden element takes its screen reader's copy
   with it (DQ-02), and no control a shopper can reach with the keyboard is ever hidden.
5. **No motion of No Sale's.** No Sale animates nothing; from phase 3 it takes Amazon's countdown
   away.

### The voice of the copy

1. **The words of the problem.** No interview exists yet, so the copy uses the words of
   [the problem](/PROBLEM.md) and of the brief: "price", "sale", "savings", "worth it", and the
   users' "was" price.[^problem] An interview's words replace them once there are some.
2. **Plain and short.** One idea a sentence; no exclamation, no pitch, no praise, no "deal".
3. **Never a saving.** No Sale never says "sale", "deal" or "saved" about a page, and never shows
   a sum of money: a total of money not spent would turn not buying into a saving to
   chase.[^users]
4. **Amazon only as the site.** "Amazon alone" and "amazon.com" say where No Sale works; nothing
   suggests No Sale is Amazon's (CMP-02).
5. **The popup speaks only when it is opened.** No notification, no welcome tab, no badge.

### How an error is worded

1. **What happened, then what to do next,** in two short sentences: "Couldn't read No Sale's
   setting. Close this and open it again."
2. **Only in the popup.** An error is never written on Amazon's page; there, a failure of No
   Sale's is Amazon's page as sent.
3. **True about the pages.** The error says what the pages are doing now ("Pages are changed as
   before"); it never names a price and never blames Amazon or the shopper.

## Considered and cut

| Layout considered | Why it was cut |
|---|---|
| A small mark beside the price: "sale hidden", or an icon | It says there was a sale, which the plan's invariants forbid[^plan] |
| The "was" price greyed, blurred or struck through again | It is still readable, and still says a sale was there |
| A blank of the same size where the framing was, so that nothing moves | A gap where something was hints at a sale; with the framing hidden before the first paint, nothing moves anyway |
| The framing removed by a script once the page is ready | It is on screen for 1.2 to 1.3 seconds first, long enough to read "-40%" (PERF-01)[^performance] |
| The "was" price on hover or on a click | It puts the saving one gesture away on every page; the users cut it, and the switch of SC-03 covers the rare need[^users] |
| The price paid copied into an element of No Sale's own | It re-draws the one thing that must stay Amazon's, and a copy can drift from what Amazon charges |
| Every badge hidden, on a card or a product page | "Overall Pick" and "Amazon's Choice" are not sales; hiding them takes away Amazon's own recommendation (DQ-04)[^data-quality] |
| A count, a badge or a colour on the toolbar icon | It says there is a sale, which the plan forbids[^plan] |
| The icon greyed while No Sale is off | It would remind the shopper that No Sale is off, but UC-04 has the popup never badge the toolbar icon; [4] of SC-03 says how long it has been off instead (guess) |
| In the popup, a list of the pages changed, or "this page: 2 things hidden" | It tells the shopper the page had a sale, and shows anyone at the profile what the owner looked at (P-03, SEC-01)[^security] |
| In the popup, money not spent, or a weekly total | It turns not buying into a saving to chase; the users cut it[^users] |
| A reload button in the popup | One more control for what Chrome's own reload does; the popup says to reload instead (guess) |
| A welcome tab opened on install | It would open on its own, which No Sale never does; a new shopper's first look is an Amazon page, and the store's listing says what No Sale does (guess) |
| An options page beside the popup | Its two settings fit in the popup, and a second screen would serve no moment of its own |
| A separate screen for a deal's product page | It is the same Amazon page under the same rules; SC-01 serves UC-02 too, each element with its phase (guess) |
| A screen for the Chrome Web Store listing, UC-05 | The listing is laid out by the store, not by No Sale; its words and screenshots are phase 5's, the owner's creative call[^plan] |
| A layout for a phone | Amazon's app is out of a Chrome extension's reach[^users] |

## Traceability

| Screen | Use case | Persona | Moment |
|---|---|---|---|
| SC-01 | UC-01 | P-01, P-02, P-03 | A sale on the product page |
| SC-01 | UC-02 | P-01, P-02 | A deal with a clock on it |
| SC-02 | UC-03 | P-01, P-02 | A page of search results |
| SC-03 | UC-04 | P-01, P-02, P-03 | A price that looks wrong; The kill date |

UC-05, whose moment is At the store's listing, has no screen of No Sale's: the store lays the
listing out (see "Considered and cut"). Before phase 2, The kill date has no screen either: the
count is read through DevTools, which the users' open item 6 leaves to the architecture or to an
earlier phase 2.

## Open to the owner

Each row is a call the draft took where the skill would have asked. Your word on the review page
replaces it, and `apply-review` carries it back. The look of every screen is yours to judge in any
case: the drawings decide only what is on a screen and where.

| # | The call | Where | The draft's recommendation |
|---|---|---|---|
| 1 | The product page is one screen for UC-01 and UC-02, not two | SC-01 | One screen: the same page under the same rules, each element with its phase |
| 2 | The coupon line | SC-01 [6], SC-02 [9] | Left as Amazon shows it until phase 3's saved coupon page shows how its line is built, as the users' open item 4 recommends. The plan's phase 3 lists coupon savings as framing to hide, so keeping the coupon changes the plan, which the architecture's deviation register would record. Decided on 2026-12-13: "keep coupons visible" (DV-06) |
| 3 | A sponsored card's framing | SC-02 [8] | Drawn as the plan's phase 4 test has it, left as Amazon sent it. Recommended, as the users' open item 5: hide the framing on every card and keep the "Sponsored" label, a change to the plan's test that the deviation register would record. Decided on 2026-12-13: "hide sponsored savings too" (DV-09) |
| 4 | Which badges are sale framing | SC-01 [4], SC-02 [6] | Hidden: "Limited time deal", "Deal of the Day", "Holiday deal", "Deal selling fast". Kept: "Amazon's Choice", "Overall Pick", "#1 Best Seller". The plan's phase 3 makes this your creative call |
| 5 | A badge told apart only by its text is held hidden until the script has read it | UX rules, what No Sale does to a page | Held hidden, so a deal badge never flashes; the cost is a badge that is not a sale missing when the script fails. The architecture decides how |
| 6 | The carousel cards of a product page in phase 1 | SC-01 [12] | As the audit says: their struck-through prices go in phase 1, their "List:" labels and deal badges in phase 4. The other way is to hide the whole row in phase 1 |
| 7 | The toolbar icon stays the same while No Sale is off | SC-01 [1], SC-03 [1] | The same icon always; [4] of the popup says how long it has been off |
| 8 | The popup's words | SC-03 | "No Sale"; "Hides the "was" price and the savings."; "On", "Off"; "Off for 2 days, 3 hours."; "Where:", "Every shop", "Amazon alone"; "37 pages changed"; "Reload the page to see the change."; and the empty and error lines. The plan's phase 2 makes them your creative call |
| 9 | The choice of where, with one shop | SC-03 [5] | Shown, as the plan and UC-04 say, though both choices do the same until a second shop is added. The other way is to show it only then |
| 10 | Phase 4's counts in the popup | SC-03 [6] | Two more plain numbers under the page count, the searches and the product pages opened from them, with no ratio and no trend |
| 11 | No reload button | SC-03 [7] | A line that says to reload; a button would be one more control |
| 12 | What the count counts | SC-01, SC-02 | A page with no sale does not move it, since the count is of pages changed; a page whose count cannot be written is changed all the same, and the count misses it |
| 13 | The popup while it loads, and its errors | SC-03 | Drawn empty until the storage answers; the error lines as written. What a page does when the switch cannot be read is the architecture's to confirm |
| 14 | The accessibility numbers, and a keyboard shortcut | UX rules, the accessibility floor | Text of at least 14 px and contrast of at least 4.5:1 in the popup; a shortcut that the manifest suggests for opening it |
| 15 | No welcome tab on install | Considered and cut | None: No Sale never opens anything on its own |

[^users]: The users
[^plan]: The plan
[^problem]: The problem
[^architecture]: "Audit: architecture"
[^data-quality]: "Audit: data quality"
[^performance]: "Audit: performance"
[^security]: "Audit: security"
[^compliance]: "Audit: compliance"
