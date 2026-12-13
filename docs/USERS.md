---
type: Users
title: "No Sale: who it is for, and when a sale price meets them"
description: The shoppers No Sale serves on Amazon, the ones it must refuse, the moments a sale price meets them and the five use cases the plan's phases build, every claim about a person a guess until an interview.
tags: [product, users]
status: draft
generated: { by: claude-code/2.1.340, at: 2026-12-13T03:30:18Z }
sources:
  - id: brief
    resource: The owner's brief, typed at the kickoff on 2026-12-09 at 16:32 UTC
    title: The kickoff brief
  - id: problem
    resource: /PROBLEM.md
    title: The problem
  - id: plan
    resource: /PLAN.md
    title: The plan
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

# Who No Sale is for

No Sale serves one problem, [PS-01](/PROBLEM.md): a shopper on a sale page decides by how much
they seem to save, not by whether the price is worth it to them. This document says who that
shopper is, who else the extension touches, who it must refuse, the moments in a day when a sale
price meets them, and the five use cases the plan's five phases build.

## How to read this

- **No interview exists yet.** There is no `docs/interviews/`. The owner is the first user, and
  the only words of theirs on record are the kickoff brief and their four answers, as quoted in
  [the problem](/PROBLEM.md) and [the plan](/PLAN.md). The owner is not the evidence either: what
  this says about a person stays a hypothesis until someone who is not the builder confirms it.
- **A field that says anything about a person ends with `(guess)`.** That covers what the owner
  would know and what the agent recommends where the skill would have asked the owner; the
  recommendations are gathered under "Open to the owner" at the end. The `interview-guide` skill
  turns each guess into a question about the past.
- **A field that states only what Amazon's pages or Chrome do** ends with a footnote to the audit
  area that measured it, or to the plan that decided it.
- **Questions are in italics, in the agent's words.** None is a quotation. The only quotations
  are the brief's, word for word.
- Ids: `P-` a persona, `AP-` an anti-persona, `UC-` a use case. Moments go by their names. The
  plan's beliefs (B-01 to B-05) and the audit's findings are named where a use case rests on one.

## The setting

- **The shop:** Amazon's US store, `www.amazon.com`: its product pages first, its search pages in
  phase 4. Other shops wait for the owner's own use to show where else the urge comes.[^plan]
- **The browser:** Chrome on a computer, Manifest V3, which Edge, Brave and Arc also run. Not
  Firefox, not Safari, not Amazon's app on a phone.[^plan]
- **The season:** December. The audit's two searches showed a struck-through price on 10 of 16
  and 14 of 16 cards, and the six product pages it opened showed savings from -25% to -92%; two of
  them set earbuds at $19.97 and $23.98 beside a "Typical price" of $199.99 and
  $299.99.[^architecture][^data-quality]
- **The framing arrives with the page:** the "was" price and the savings are in the HTML Amazon
  sends, on screen 0.7 to 1.2 seconds after the page starts, before an ordinary script could
  act.[^performance]
- **What No Sale holds:** nothing about the shopper. A count of pages changed and, from phase 2,
  the switch, both in `chrome.storage.local`; no server, no account, no analytics.[^plan]
- **Who is around it:** the shopper; the Chrome profile it is installed in, which another person
  may use too; from phase 5, the Chrome Web Store and the strangers who install from it (guess).

## Primary persona

### P-01: The owner, shopping on Amazon for themselves

- **Name and role:** the owner, who asked for a "No sale extension" and is its first user: a
  person buying things for themselves on Amazon who wants to "evaluate if the price is worth it to
  you", and finds the saving decides instead: "I have to buy it ik saving so much".[^brief] They
  are also its builder, a second role with its own scope below (guess).
- **The account they sign in with:** their own Amazon account, signed in, in their own Chrome
  profile; No Sale has no account of its own. The audit saw only signed-out pages, so whether a
  signed-in page (a Prime price, a Prime-only deal) puts its framing in the same block is not yet
  known (guess).
- **Setting:** one person at home, with a laptop or a desktop running Chrome and a phone with
  Amazon's app; no staff, no team; Central time, the plan's zone, read from the owner's
  commits (guess).
- **Volume:** in December, five to fifteen Amazon product pages a day, most of them on sale, from
  one to three searches. The plan's number is a floor, not an estimate: ten pages changed in the
  fourteen days to 2026-12-23 (guess).
- **A full day, by the clock** (Central time):
  - 07:30, on the phone, Amazon's app: a delivery notice, a deal pushed to them; out of the
    extension's reach (guess)
  - 09:00 to 17:00, at the computer with Chrome open: now and then a link to an Amazon product,
    from a chat, an article or an email (guess)
  - 12:35, at lunch: a "Limited time deal" on something they looked at last week (guess)
  - 18:00 to 20:30, away from the computer (guess)
  - 20:50, a search for something they need, three to five product pages opened from it (guess)
  - 21:15, on one of them, the decision: add to cart, or close the tab (guess)
  - 22:00, the laptop shut, one page left open to think about until tomorrow (guess)
- **The tools and screens they touch today, in order:** Chrome; Amazon's search box or a link;
  the search results; the product page, with its price block, its size and colour choices, its
  "Used" row, its reviews and its delivery date; the cart; checkout. On the phone, Amazon's app
  for the same steps (guess).
- **What they type and what they read:** they type a search of two or three words and pick a size
  or a colour; they read the title, the photos, the stars, the price block and the delivery date.
  The price block hands them three numbers, the price, the "was" price and the share saved, and
  the last is the one read first (guess).
- **Interruptions and physical environment:** at a desk in the day, between other work; at home in
  the evening, tired, on a laptop, with the household and messages around them. The page
  interrupts itself too, with a countdown and a "% claimed" bar (guess).
- **Trust posture:** they do not believe Amazon's "Typical price", and it pulls them anyway; that
  is the brief. Toward No Sale, a page it leaves as Amazon's because it does not recognise it is
  an acceptable "I don't know"; a price that looks wrong sends them to Amazon's own page to check;
  one price hidden or changed and they remove it (guess).
- **Tolerances:** the latency ceiling is none of the framing on screen at any moment, the first
  paint included: a script alone would show it for 1.2 to 1.3 seconds, long enough to read
  "-40%".[^performance] No page may be slower to show than without the extension. The acceptable
  miss is a sale left showing on up to one sale page in ten, while the price paid is never
  touched; phase 3's kill criterion is more than two pages sent back with framing showing. Never
  acceptable: the price paid hidden, changed or replaced by the "was" price; a page that says it
  had a sale; a button or a size choice that stops working (guess).
- **What they must never be shown:** the "was" price under any label ("List Price:", "Typical
  price:", "Was"), in every copy of the price block and in the size and colour choices; the amount
  or share saved; from phase 3, deal badges, countdowns, "% claimed" bars and coupon savings; from
  phase 4, the same on search cards; and anything from No Sale on a sale page that says a sale was
  there. A screen reader must not say the "was" price either.[^data-quality] Which of these pulls
  hardest is not known (guess).
- **Authorization scope, in the system's own terms:**
  - As a shopper, in Chrome: the user of their profile. They load `dist/` unpacked at
    `chrome://extensions` in developer mode, turn the extension off or remove it there, and from
    phase 2 use the popup's switch.[^plan]
  - What the extension is granted for them: its stylesheet and content script on the pages its
    `content_scripts.matches` names (Amazon's product pages, its search pages from phase 4), with
    no `host_permissions` key;[^architecture] the `storage` permission, for `chrome.storage.local`,
    never the page's `localStorage`, which Amazon's scripts share. It reads only the price block
    and the cards, and writes only the count and the switch.[^security]
  - As the builder: the source; the saver, `tools/save-amazon-pages.ts`, run by hand at most three
    products a search;[^compliance] and the selectors, which ship inside the package and change
    only with a new version.[^security]
  - Their Amazon account, orders, name and delivery address: outside the scope, though the pages
    carry them; nothing of No Sale reads them.[^security]
- **Success:** on a sale page they decide on the price alone, and by 2026-12-23 at least one thing
  they looked at on sale was left unbought, with the extension still on (guess).

## Secondary personas and anti-personas

No Sale has no accounts and no roles, so its authorization boundaries are Chrome's and the store's:
the builder's machine against a stranger's (P-02), the Chrome profile against the person at the
keyboard (P-03), and the extension against everyone who would like its view of Amazon's pages
(AP-03).

### P-02: A shopper who installs No Sale from the Chrome Web Store

- **Name and role:** a person who shops on Amazon from Chrome on a computer, knows the pull of a
  saving, and finds No Sale in the store after phase 5; they did not build it and have never met
  the owner (guess).
- **The account they sign in with:** the Google account their Chrome uses for the store, and their
  own Amazon account in their own profile; No Sale's, none (guess).
- **Setting:** at home, on their own computer, in Chrome or another browser that runs Chrome's
  extensions; `amazon.com`. A shopper on Amazon's UK or German store would find No Sale doing
  nothing, since only the US pages were audited (guess).
- **Volume:** fewer pages than the owner: a few product pages a week, more in December (guess).
- **A full day, by the clock** (their own time):
  - 20:05, reads a post or a friend's message about buying things for the saving (guess)
  - 20:10, searches the Chrome Web Store, opens No Sale's listing, reads it and its privacy
    policy (guess)
  - 20:12, installs, and accepts Chrome's warning that the extension can read and change their
    data on Amazon's site (guess)
  - 20:15, opens an Amazon product page to see what changed (guess)
  - on the evenings after, a search and a few product pages, as in P-01's 20:50 to 22:00 (guess)
- **The tools and screens they touch today, in order:** the store's search; No Sale's listing and
  its privacy policy; Chrome's install prompt; Amazon's search and product pages; from phase 2,
  the popup; `chrome://extensions`, to remove it (guess).
- **What they type and what they read:** a few words in the store's search; then the listing's
  first lines, the permission warning, the privacy policy and the reviews; then Amazon's price
  block, as P-01 reads it (guess).
- **Interruptions and physical environment:** as P-01's evening: at home, tired, on a laptop, with
  messages coming in (guess).
- **Trust posture:** warier than the owner: an extension from a stranger that can read their
  Amazon pages. They read the install warning and the privacy policy, and expect the promise that
  nothing leaves the browser to be true. A page left as Amazon's is fine; a price hidden is a
  one-star review and a removal (guess).
- **Tolerances:** the same ceiling and the same errors never acceptable as P-01's; less patience
  with a miss, since they cannot fix a selector and must wait for a new version (guess).
- **What they must never be shown:** everything P-01 must never be shown; anything that suggests
  No Sale is Amazon's;[^compliance] a request for an account, an email address or a rating
  (guess).
- **Authorization scope, in the system's own terms:** the same manifest grant as P-01's, accepted
  through Chrome's install warning, which `content_scripts.matches` alone produces.[^architecture]
  They run the package the store serves, built from the commit the gate tested: no developer mode,
  no source, no way to change a selector, so a fix reaches them only as a new version through the
  store's review. Their count and switch live in their own profile's `chrome.storage.local`, and
  nothing of theirs reaches the owner, whose only view of them is the store's count of weekly
  users. The boundary P-02 marks: the builder sees no store shopper's data.[^plan]
- **Success:** they keep it on, and decide on the price; the plan can see only the first half, as
  the store's weekly users (guess).

### P-03: Someone else at the same Chrome profile

- **Name and role:** a member of the owner's household who borrows the same computer and Chrome
  profile to buy something on Amazon, and never chose No Sale. Whether this person exists is the
  owner's to say (guess).
- **The account they sign in with:** whichever Amazon account is signed in in that profile,
  perhaps the owner's (guess).
- **Setting:** the household's shared laptop, in the evening (guess).
- **Volume:** a few Amazon pages a week (guess).
- **A full day, by the clock:**
  - 19:00, borrows the laptop, searches, opens one product page, buys (guess)
  - 19:10, hands it back (guess)
- **The tools and screens they touch today, in order:** the same Chrome profile; Amazon's search,
  a product page, the cart and checkout (guess).
- **What they type and what they read:** a search; the price, the reviews and the delivery date.
  They may notice there is no "was" price where they expected one (guess).
- **Interruptions and physical environment:** the laptop borrowed in a hurry, between other things
  at home (guess).
- **Trust posture:** they do not know No Sale is there. A missing "was" price reads as Amazon
  having no sale, which is harmless; a price that looks wrong to them is the same failure as for
  P-01 (guess).
- **Tolerances:** the price paid exactly as Amazon shows it, and no page broken; they will not go
  looking for a switch (guess).
- **What they must never be shown:** what the owner looked at. No Sale keeps no page address, no
  product and no time, only counts and the switch, so the popup can show a number and nothing
  more.[^security] That this matters to them at all is unconfirmed (guess).
- **Authorization scope, in the system's own terms:** in Chrome, the same as P-01 as a shopper.
  The extension acts for the profile, not for a person, cannot tell who is at the keyboard and
  does not try; anyone at the profile can open the popup, read the count and turn the switch from
  phase 2.[^plan] Not the builder's scope: no developer mode, no source. The boundary P-03 marks:
  whatever No Sale stores is readable by anyone at the profile, so it stores nothing personal
  (guess).
- **Success:** they buy what they came for at the price Amazon shows, and nothing about the
  owner's shopping reaches them (guess).

### AP-01: The deal hunter, who wants the saving shown

- **Who:** a shopper who buys because of the saving and wants more of it: price histories, deal
  alerts, a verdict on whether a price is a good one (guess).
- **Why the product refuses them:** what they want is the framing PS-01 is about. The plan does
  not say whether a price is a good one, since that brings a comparison back.[^plan]
- **How it recognises them:** No Sale knows no person; it recognises the request. A review or a
  message asking for the saving on hover, a price history or a "good deal" mark is theirs, and so
  is a switch left off for more than three days, the plan's phase 2 kill criterion (guess).
- **What it does:** nothing for them. No setting shows the saving, and the listing's first line
  says what is hidden, so they can pass it by (guess).

### AP-02: The shopper who wants to be stopped from buying

- **Who:** someone who wants Amazon blocked, the price hidden, the buy button gone, a spending cap
  or a wait before checkout (guess).
- **Why the product refuses them:** No Sale hides the saving, never the price: the shopper must
  still judge the price, and the cart and checkout are left as they are.[^plan]
- **How it recognises them:** by what they ask for: the price hidden, a button removed, a timer, a
  limit (guess).
- **What it does:** shows the price paid, always, and the listing says what it does not do, so
  they look for a blocker instead (guess).

### AP-03: Whoever wants what the extension can see

- **Who:** a marketer, a seller, an affiliate scheme, an analytics firm, or a buyer for the
  extension once it has users: each wants what No Sale could see of a shopper's Amazon pages, or
  a way to change them (guess).
- **Why the product refuses them:** nothing leaves the browser, by the plan's invariant;[^plan]
  every line the extension runs is in its package, and the pages it runs on carry the shopper's
  name and delivery location.[^security]
- **How it recognises them:** by the change they ask for: a network permission or call, a rule
  file fetched from a server, an affiliate tag added to Amazon's links, usage statistics, an offer
  to buy the extension or to earn from it (guess).
- **What it does:** refuses. Phase 5's tests hold the line: no network call in `src/`, and no
  permission beyond what the phases need.[^plan]

## Moments in the day

### A deal with a clock on it

- **Who:** P-01 (guess)
- **Clock time:** 12:35, at lunch (guess)
- **What they were doing 30 seconds before:** clicked a link to a product they looked at last
  week, now a "Limited time deal" with a countdown and a "% claimed" bar (guess)
- **The question:** *Do I want this at this price, whether or not the deal ends tonight?* (guess)
- **What they would open today:** the same page as Amazon shows it, the clock running; perhaps the
  page from last week in their history, to see whether the price moved (guess)
- **Time available:** under a minute, and the clock makes it feel shorter (guess)
- **What they do with the answer:** buy, or close the tab and let the deal end (guess)

### A page of search results

- **Who:** P-01, and P-02 after installing (guess)
- **Clock time:** 20:50 (guess)
- **What they were doing 30 seconds before:** typed a two-word search for something they need,
  such as the audit's "air fryer" (guess)
- **The question:** *Which of these are worth opening, at their prices?* (guess)
- **What they would open today:** the search results as Amazon shows them, where 14 of 16 cards of
  that search carried a struck-through price;[^architecture] Amazon's sort by price, which orders
  the cards but keeps every struck-through price (guess)
- **Time available:** two or three minutes (guess)
- **What they do with the answer:** open three to five product pages (guess)

### A sale on the product page

- **Who:** P-01; P-02 after installing; P-03 now and then (guess)
- **Clock time:** 21:15 (guess)
- **What they were doing 30 seconds before:** opened a product page from the search, its price
  block showing a price, a "Typical price" over ten times higher and "-92%", as one of the audit's
  saved pages does;[^data-quality] how often a page goes that far is not known (guess)
- **The question:** *Is $23.98 worth it to me for a pair of earbuds?*: the brief's "evaluate if
  the price is worth it to you", on one page[^brief] (guess)
- **What they would open today:** the page as it is, and the sum in their head of what they would
  pay for it anyway; or they leave and come back a day later, or buy[^problem] (guess)
- **Time available:** one to two minutes (guess)
- **What they do with the answer:** add to cart or buy now, or close the tab (guess)

### A price that looks wrong

- **Who:** P-01 (guess)
- **Clock time:** 21:30, a few evenings a month (guess)
- **What they were doing 30 seconds before:** with No Sale on, a product page showed a price that
  seemed too low or too high for the thing, or a price block emptier than usual (guess)
- **The question:** *Is that really the price, or did No Sale hide something it should not?*
  (guess)
- **What they would open today:** before the popup exists, `chrome://extensions`, the extension
  turned off and the page reloaded; or a private window, where Chrome runs no extension unless it
  is allowed there (guess)
- **Time available:** a minute (guess)
- **What they do with the answer:** turn it back on; or save the page and send it to the builder
  as a new case (guess)

### The kill date

- **Who:** P-01, as the owner who decides (guess)
- **Clock time:** 2026-12-23, the plan's first kill date, in the morning (guess)
- **What they were doing 30 seconds before:** a reminder of the kill date (guess)
- **The question:** *How many pages did it change, and did I leave something unbought that I
  would have bought for the saving?* (guess)
- **What they would open today:** nothing shows the count before phase 2's popup: DevTools'
  console on an Amazon tab, set to the extension's own context, reading `chrome.storage.local`
  (guess)
- **Time available:** ten minutes (guess)
- **What they do with the answer:** say scale, iterate or sunset, as the plan asks on that
  date[^plan] (guess)

### At the store's listing

- **Who:** P-02 (guess)
- **Clock time:** 20:10 (guess)
- **What they were doing 30 seconds before:** searched the Chrome Web Store for something that
  hides sale prices (guess)
- **The question:** *What does this read on my Amazon pages, where does it send it, and is it
  Amazon's?* (guess)
- **What they would open today:** the listing, its permissions, its privacy policy and its reviews
  (guess)
- **Time available:** a minute or two, then install or close (guess)
- **What they do with the answer:** install, or go back to the search (guess)

## Use cases

Each use case is one phase of [the plan](/PLAN.md), and each survives the question "would they
choose this over what they open today?" only as far as its guesses hold.

### UC-01: Is this price worth it, on a product page

**Serves:** PS-01

- **Phase and belief:** phase 1, the tracer bullet; B-01.[^plan]
- **The moment it serves:** A sale on the product page.
- **The questions:** *Is this price worth it to me?*, and no other. The only answer the extension
  gives is the price Amazon charges, with nothing beside it (guess).
- **The data it needs, and where that lives:** the product page's HTML as Amazon sends it, which
  already holds the "was" price and the savings;[^performance] the price block,
  `#corePriceDisplay_desktop_feature_div`, with the price paid as `.priceToPay`, the "was" price
  as `.basisPrice` and the share saved as `.savingsPercentage`; every copy of that block, the
  hidden "Used" row and the struck-through prices of the size and colour choices
  included;[^architecture] the stylesheet and script in the extension's package; the count in
  `chrome.storage.local`.[^security] Nothing about the shopper.
- **Required latency:** none of the framing visible at the first paint or after it, and the price
  paid visible as soon as Amazon draws it. A script alone would leave "-40%" on screen for 1.2 to
  1.3 seconds, which is why the manifest's stylesheet does the hiding
  ([PERF-01](/audit/performance.md), [ARCH-04](/audit/architecture.md)).[^performance]
- **What a wrong answer costs, and to whom:** framing left showing is a miss: the shopper reads the
  saving and the pull is back, and they pay for whatever they buy because of it. The price paid
  hidden or changed is a failure: they judge, or buy, at a price that is not the one charged, and
  the owner stops trusting the extension; the plan kills phase 1 on one such page. A broad
  selector would cause it: `#corePrice_feature_div .a-price` also matches the "was" price
  ([DQ-03](/audit/data-quality.md)).[^data-quality] What the shopper loses to a purchase made for
  the saving is not known (guess).
- **Why this and not what they have:** today they open the same page and do the sum in their head,
  or leave and come back tomorrow;[^problem] either way the saving is read first. A price tracker
  beside the page adds a comparison, the opposite of the aim. The near rival is an ad blocker's
  element-hiding filter, which a builder could write in two lines; No Sale beats it by being tested
  on saved pages so that the price paid is never caught, by covering every copy of the block and
  the screen reader's copy, and by being one install for a shopper who writes no filters. Whether
  a filter would do for the owner is theirs to say (guess).
- **Refusal behaviors:** a page whose price block it does not recognise is left exactly as Amazon
  sent it; a page with no sale is left as it was; it never says a sale was hidden, by a badge, a
  count or a colour on the page; it never hides the price paid and never changes a number; it does
  nothing in the cart or at checkout.[^plan]
- **Several turns or chained tools:** none. One stylesheet applied before the page is built, one
  content script that adds one to the count; no model, no service worker.[^architecture]
- **The eval categories that guard it:** the saved-page cases, run by vitest: the price paid
  unchanged, read from `.priceToPay` alone; no "was" price and no amount or share saved left, in
  any copy; the implausible "Typical price" page ([DQ-01](/audit/data-quality.md)); the screen
  reader's copy hidden with the visible one (DQ-02); the wrong answer first, a page with no sale
  and a page whose block is not recognised coming out as they went in (DQ-05); no name in a saved
  page (SEC-01). The end-to-end case in Chromium: no framing visible at the first paint, and the
  count up by one.[^plan][^audit]
- **The metric that proves it worked:** the count of Amazon pages changed in the owner's Chrome,
  ten by 2026-12-23, with at least one thing looked at on sale left unbought, the plan's phase 1
  signal: NS-01 for the count and DR-01 for the thing left unbought, in
  [the key metrics](/KEY_METRICS.md). Only the owner can report the second half (guess).

### UC-02: Is it worth it without the deal's clock and badge

**Serves:** PS-01

- **Phase and belief:** phase 3; B-02.[^plan]
- **The moment it serves:** A deal with a clock on it.
- **The questions:** *Do I want this at this price, whether or not the deal ends?*, and, after
  picking another size or colour, the same question with nothing come back (guess).
- **The data it needs, and where that lives:** deal badges, told apart by their text and their
  owner, `data-csa-c-owner="DealsX"`, from badges that are not sales, such as "Overall
  Pick";[^data-quality] countdowns, "% claimed" bars and coupon lines on a product page, which the
  audit's sample does not hold, so phase 3 saves a lightning deal and a coupon page before its
  code ([DQ-05](/audit/data-quality.md)); the price block as Amazon's scripts redraw it after a
  size or colour is picked, watched alone, since the pages are heavy.[^performance]
- **Required latency:** as UC-01: no badge, timer or bar visible at the first paint, nor after a
  size or colour is picked; the audit could not measure a redraw (guess).
- **What a wrong answer costs, and to whom:** a badge or a timer left is a miss, and the urgency is
  back. A badge hidden that is not a sale, such as "Overall Pick", takes away Amazon's own
  recommendation, which the shopper may judge by (DQ-04). A coupon is the hard one: its "Save 20%"
  is a saving, but clipping it lowers what the shopper pays, so hiding it can cost them the
  coupon's amount; whether a coupon is framing or part of the price is the owner's call at phase 3
  (guess).
- **Why this and not what they have:** today they see the clock and decide against it, and nothing
  they have takes the clock away. An ad blocker's filter cannot tell a deal badge from "Overall
  Pick" without rules on the badge's text, which a shopper would not write (guess).
- **Refusal behaviors:** a badge it does not know stays; a badge that is not a sale stays; a page
  it cannot read is left as Amazon's; it never hides the price paid,[^plan] and never touches the
  add-to-cart button or the size and colour choices themselves (guess).
- **Several turns or chained tools:** none. The stylesheet, and a watcher on the price block alone
  for the redraw ([PERF-02](/audit/performance.md)).[^performance]
- **The eval categories that guard it:** one saved page for each kind of framing found; the wrong
  answer first, a badge that is not about a sale staying; end to end, after a size or colour is
  picked, no framing back.[^plan]
- **The metric that proves it worked:** the count keeps its pace and the owner sends back no page
  with a badge or a timer showing through, the plan's phase 3 signal: NS-01 and GR-03 in
  [the key metrics](/KEY_METRICS.md) (guess).

### UC-03: Which results are worth opening, by their price

**Serves:** PS-01

- **Phase and belief:** phase 4; B-03.[^plan]
- **The moment it serves:** A page of search results.
- **The questions:** *Which of these are worth opening, at their prices?* (guess)
- **The data it needs, and where that lives:** the search cards,
  `div[data-component-type="s-search-result"]`, with their struck-through prices labelled "List:",
  "Typical:" or "Typical price:" ([ARCH-07](/audit/architecture.md));[^architecture] deal badges
  such as "Holiday deal" and "Deal selling fast", beside "Overall Pick";[^data-quality] the
  carousels, such as "Customers also bought", and the cards added as the page scrolls.[^plan]
- **Required latency:** as UC-01, card by card: no struck-through price visible when a card
  appears, on the first screen and on the cards loaded as it scrolls (guess).
- **What a wrong answer costs, and to whom:** a card's saving left draws the eye to it, which is
  B-03's guess; a card's price hidden is the same failure as on a product page; a "List:" label
  left without its price is noise that hints at a sale (guess).
- **Why this and not what they have:** today the results page itself, or Amazon's sort by price,
  which orders the cards but leaves every struck-through price in place (guess).
- **Refusal behaviors:** a card with no sale is left as it was, and the plan's test leaves a
  sponsored card as it was;[^plan] it never reorders, removes or adds a card (guess).
- **Several turns or chained tools:** none. A stylesheet for the cards, and a watcher for cards
  added on scroll, which the architecture decides (guess).
- **The eval categories that guard it:** a saved search page: each card keeps its price paid and
  loses its "was" price, its percentage and its deal badge; a sponsored card and a card with no
  sale unchanged; end to end, cards loaded as the page scrolls changed too.[^plan]
- **The metric that proves it worked:** fewer product pages opened per search, with the extension
  left on for search pages, the plan's phase 4 signal: DR-03 in
  [the key metrics](/KEY_METRICS.md) (guess).

### UC-04: Pause it, and see what it has done

**Serves:** PS-01

- **Phase and belief:** phase 2; B-04.[^plan]
- **The moments it serves:** A price that looks wrong; The kill date.
- **The questions:** *What does Amazon's own page say here?*, *How many pages has it changed?*,
  and, while it is off, *How long has it been off?* (guess)
- **The data it needs, and where that lives:** the switch (on or off, for every shop or for Amazon
  alone, and since when) and the count, in `chrome.storage.local`, never in the page's
  `localStorage`, which Amazon's scripts can read ([SEC-04](/audit/security.md));[^security] the
  popup, opened from the toolbar.[^plan] No page address, product or time is stored, since anyone
  at the profile can open the popup (P-03) (guess).
- **Required latency:** the popup shows the switch and the count as it opens, with nothing to
  fetch; the switch applies from the next page load, as the plan's test reloads (guess).
- **What a wrong answer costs, and to whom:** a switch that says on while the page shows the
  saving, or the reverse, misleads the shopper about what they are looking at; a wrong count
  misleads the owner's decision at each kill date (guess).
- **Why this and not what they have:** today, `chrome://extensions` and a reload, or a private
  window. The private window may win for a one-page look; the switch wins on what the others lack:
  it says how long it has been off, so it is not left off by accident, it can pause Amazon alone,
  and it shows the count, which nothing else does. That the "was" price is wanted at all is B-04's
  guess (guess).
- **Refusal behaviors:** the popup never opens on its own, never badges the toolbar icon or a page,
  never lists which pages it changed or what they cost; with the switch off, a page comes out
  exactly as Amazon sent it.[^plan]
- **Several turns or chained tools:** none. One read and one write of `chrome.storage.local`, from
  the popup and the content script; no worker unless the architecture needs one.[^architecture]
- **The eval categories that guard it:** with the switch off, a saved sale page comes out exactly
  as it went in, end to end; turned back on, the next page is changed; the count shown is the
  count stored.[^plan]
- **The metric that proves it worked:** the owner turns it off now and then and back on within a
  day, and never leaves it off more than three days in a row, the plan's phase 2 signal and kill
  criterion: DR-02 in [the key metrics](/KEY_METRICS.md) (guess).

### UC-05: Can I trust it with my Amazon pages

**Serves:** PS-01

- **Phase and belief:** phase 5; B-05.[^plan]
- **The moment it serves:** At the store's listing.
- **The questions:** *What does it read, what does it keep, where does it send it, and is it
  Amazon's?* (guess)
- **The data it needs, and where that lives:** the listing, the privacy policy and the
  screenshots, under `store/`; the store dashboard's purpose, permission reasons and data boxes,
  where page content counts as user data even when it stays on the machine
  ([CMP-01](/audit/compliance.md));[^compliance] the manifest's `matches` and `permissions`, which
  make Chrome's install warning ([ARCH-06](/audit/architecture.md)); the package, built from the
  commit the gate tested.[^plan]
- **Required latency:** the listing answers the four questions on its first screen, before the
  reader scrolls; the store's own review time is outside the product (guess).
- **What a wrong answer costs, and to whom:** a policy that says more or less than the code does
  breaks the store's user data policy and the reader's trust, and can get the listing refused,
  which costs the owner the listing and every installed shopper their updates; a name or icon that
  looks like Amazon's is refused too ([CMP-02](/audit/compliance.md)).[^compliance] A permission
  beyond Amazon's pages makes the warning broader and an install less likely (guess).
- **Why this and not what they have:** today they have no extension for this: Amazon's page as it
  is, an ad blocker they would have to teach, or a price tracker, which shows more of the saving,
  not less (guess).
- **Refusal behaviors:** no account, no sign-in, no email address; no claim to be made by Amazon;
  no permission beyond what the phases need; nothing sent anywhere.[^plan][^compliance]
- **Several turns or chained tools:** none.
- **The eval categories that guard it:** the package the store receives is the one the gate
  tested; the manifest's permissions are no more than the phases need; the privacy policy's claims
  hold against the code, with no network call in `src/`.[^plan]
- **The metric that proves it worked:** the store's count of weekly users, ten or more by
  2027-03-17, the plan's phase 5 signal and kill criterion: DR-04 in
  [the key metrics](/KEY_METRICS.md) (guess).

### Considered and cut

| Considered | Why it was cut |
|---|---|
| A price history or a "fair price" verdict beside the price | It brings a comparison back, the framing No Sale removes; the plan rules it out[^plan] |
| The "was" price on hover or on a click | It puts the saving one gesture away on every page; UC-04's switch covers the rare need (guess) |
| Asking the shopper what they would pay before the price shows | It hides the price, which the plan's first invariant forbids, and adds a step to every page (guess) |
| A badge, a count or a colour on the toolbar icon on a sale page | It says there is a sale, which the plan's invariants forbid[^plan] |
| A weekly note of what was left unbought, or of money not spent | It turns not buying into a saving to chase, and the popup never speaks first (guess) |
| The "You saved" line in the cart and at checkout | It comes after the decision; the plan rules it out[^plan] |
| Amazon's Today's Deals page | A shopper who opens it is looking for savings, AP-01 at that moment, and hiding its framing would leave an empty page (guess) |
| Amazon's app on a phone | A Chrome extension cannot reach it. How much of the owner's buying happens there decides how much of PS-01 No Sale can reach (guess) |
| Deal emails | They live on a mail site, which would need a permission beyond Amazon's pages; the plan asks only for what a phase needs[^plan] |
| Other shops, Firefox and Safari | The owner chose Amazon and Chrome on the desktop first[^plan] |
| Amazon's stores outside the US | Their pages were not audited; the listing says `amazon.com` until a plan adds another (guess) |

## Traceability

| Use case | Personas | Moment | Serves | Phase | Belief | Findings it rests on |
|---|---|---|---|---|---|---|
| UC-01 | P-01, P-02, P-03 | A sale on the product page | PS-01 | 1 | B-01 | ARCH-01, ARCH-02, ARCH-04, PERF-01, DQ-01, DQ-02, DQ-03, DQ-05, SEC-01 |
| UC-02 | P-01, P-02 | A deal with a clock on it | PS-01 | 3 | B-02 | DQ-04, DQ-05, PERF-02 |
| UC-03 | P-01, P-02 | A page of search results | PS-01 | 4 | B-03 | ARCH-07, DQ-04 |
| UC-04 | P-01, P-02, P-03 | A price that looks wrong; The kill date | PS-01 | 2 | B-04 | ARCH-05, SEC-01, SEC-04 |
| UC-05 | P-02 | At the store's listing | PS-01 | 5 | B-05 | ARCH-06, SEC-03, CMP-01, CMP-02 |

| Anti-persona | Refused in | By |
|---|---|---|
| AP-01 | UC-01, UC-04 | No setting shows the saving; the switch shows Amazon's own page, nothing more |
| AP-02 | UC-01, UC-02 | The price paid is always shown, and the buy controls are left alone |
| AP-03 | UC-04, UC-05 | Only counts and the switch are stored, nothing is sent, and no permission is added |

## The demo

There is no demo yet: no product code exists, and no saved page is committed. It will be phase 1's,
on the pages the audit saved on 2026-12-09, once phase 1 commits them trimmed under
`tests/pages/`:[^data-quality]

1. product-3, earbuds at $23.98 beside "Typical price: $299.99" and "-92%". With No Sale, the
   block shows $23.98 and nothing else from the first paint, and the price paid reads the same as
   before.
2. product-1, $29.95 beside "List Price: $49.95" and "-40%": the same.
3. A product page with no sale, saved before the code: unchanged.
4. The count in `chrome.storage.local`, up by one for each sale page.

Later phases add their own pages: a lightning deal and a coupon page in phase 3, a search page in
phase 4. This section is written again against the committed pages when they exist, and what the
owner wants shown first is theirs to choose (guess).

## Open to the owner

Each item is a recommendation the draft took as a guess where the skill would have asked. The
owner's word replaces it, and an interview with a shopper who is not the builder replaces both.

1. **Where you buy.** Chrome on a computer, or Amazon's app on a phone? If mostly the phone, No
   Sale reaches little of PS-01. Recommended: count a week of your purchases by where they were
   made.
2. **P-03.** Does anyone else use your Chrome profile? If not, cut P-03; storing nothing personal
   stays, for P-02's sake.
3. **An ad blocker's filter.** Would two lines of element-hiding do for you? If yes, the case for
   No Sale rests on P-02 and on the phases after the first. Recommended: keep the plan; say so in
   the review.
4. **Coupons, phase 3.** Framing to hide, or part of the price to keep? Hiding a coupon can cost
   the shopper its amount. Recommended: leave a coupon as Amazon shows it until phase 3's saved
   pages show how its line is built, since the first invariant puts the price paid first.
   Decided on 2026-12-13: "keep coupons visible" (the architecture's DV-06).
5. **Sponsored cards, phase 4.** The plan's test leaves a sponsored card as it was; a sponsored card
   with a struck-through price would then keep its saving. Recommended: hide the framing on every
   card and leave the "Sponsored" label. Decided on 2026-12-13: "hide sponsored savings too"
   (the architecture's DV-09).
6. **Reading the count on 2026-12-23.** Before phase 2's popup, the count is read only through
   DevTools. Recommended: the architecture settles it, or phase 2 is built before that date.
7. **The miss you accept.** Recommended: up to one sale page in ten left showing its saving, and no
   price paid ever touched.
8. **Amazon outside the US.** Recommended: `amazon.com` only until a plan adds another store, and
   the listing says so.
9. **Interviews.** Recommended: three to five shoppers who are not the builder and bought
   something on sale on Amazon in the last month; the `interview-guide` skill writes the guide
   from the guesses above.

[^brief]: The kickoff brief
[^problem]: The problem
[^plan]: The plan
[^audit]: The audit
[^architecture]: "Audit: architecture"
[^data-quality]: "Audit: data quality"
[^performance]: "Audit: performance"
[^security]: "Audit: security"
[^compliance]: "Audit: compliance"
