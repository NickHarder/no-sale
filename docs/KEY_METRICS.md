---
type: Key Metrics
title: "No Sale: the key metrics"
description: The north star, drivers and guardrails that say whether No Sale keeps the saving out of the owner's decisions, each read on the owner's machine, in the gate or in the store, none measured yet.
tags: [metrics, product]
status: draft
generated: { by: claude-code/2.1.340, at: 2026-12-13T03:38:04Z }
sources:
  - id: plan
    resource: /PLAN.md
    title: The plan
  - id: users
    resource: /USERS.md
    title: The users
  - id: wireframes
    resource: /WIREFRAMES.md
    title: The wireframes
  - id: architecture
    resource: /ARCHITECTURE.md
    title: The architecture
  - id: compliance
    resource: /audit/compliance.md
    title: "Audit: compliance"
---

# No Sale: the key metrics

How the project knows No Sale does what [PS-01](/PROBLEM.md) asks: a shopper on a sale page
deciding on the price, not on the saving. One north star, four drivers and three guardrails, each a
section below with its card. The primary persona is the owner, [P-01](/USERS.md), and the promise
to them is UC-01's: on a sale page, the price Amazon charges with nothing beside it.

## How to read this

- **Nothing leaves the browser, so nothing is collected.** The plan's invariant rules out a
  server, an account and analytics.[^plan] Every number here is read where it already is:
  `chrome.storage.local` in the owner's Chrome (with DevTools in phase 1, in the popup from phase
  2), the saved-page cases' verdicts in `make gate`, the owner's own records (their Amazon order
  history, what they report), and from phase 5 the Chrome Web Store's count of weekly users. No
  metric adds a way out of the browser.
- **Nothing is measured yet.** No product code exists, and no baseline does. Each metric says how
  and when its first value is taken, and its "Value now" line says none until then. A value is
  written here only by `make attest`, once the metric's computation exists under
  `docs/computations/`; none does yet (see "Open to the owner").
- **The windows are the plan's.** The plan reads its signals on kill dates fourteen days apart,
  2026-12-23, 2027-01-06, 2027-01-20 and 2027-02-03, then on 2027-03-17 for the store.[^plan] A
  metric read over a window is read over the 14 days that end on one of them.
- **Recommended** marks a call this draft took where the documents are silent; every one is listed
  under "Open to the owner". **(guess)** marks a claim about a person, as in
  [the users](/USERS.md).
- **Ids:** `NS-` the north star, `DR-` a driver, `GR-` a guardrail. The use cases, personas and
  moments are [the users'](/USERS.md); the data (`DATA-`) and the eval categories (`EV-`)
  [the architecture's](/ARCHITECTURE.md); the screens (`SC-`) [the wireframes'](/WIREFRAMES.md).

## At a glance

| Id | Metric | Source | From phase | Target |
|---|---|---|---|---|
| NS-01 | Sale pages decided on with the saving out of sight | `pagesChangedCount` (DATA-03) in `chrome.storage.local` | 1 | 10 or more a window |
| DR-01 | Sale items left unbought | The owner's list and their Amazon order history | 1 | 1 or more by 2026-12-23 |
| DR-02 | Longest stretch switched off | The switch (DATA-04), with two numbers recommended for it | 2 | Under 24 hours; never over 72 |
| DR-03 | Product pages opened per search | Two counts phase 4 adds to DATA-03 | 4 | Below a baseline window, recommended |
| DR-04 | Weekly users in the Chrome Web Store | The store's developer dashboard | 5 | 10 or more by 2027-03-17 |
| GR-01 | Pages with the price paid hidden or changed | EV-01 and EV-03 in `make gate`; pages the owner sends back | 1 | 0 |
| GR-02 | Ways out of the browser | EV-06 and EV-07 in `make gate` | 1 | 0 |
| GR-03 | Sale framing on screen | EV-02 and EV-04 in `make gate`; pages the owner sends back | 1 | 0 in the gate; 2 or fewer sent back a window |

## North star

### NS-01: Sale pages decided on with the saving out of sight

**Behavior:** the owner opens an Amazon page that has a sale, with No Sale left on, and decides to
buy or to close the tab with the price paid as the only number in view; the number counts those
pages.

**Baseline:** none yet (2026-12-09). No Sale is not built and no count exists. Nor is there a
"before" to read, since nothing counts sale pages without the extension: the count starts at 0 on
the day `dist/` is loaded, and the first window's value, read on 2026-12-23, is the baseline the
later windows are read against.

**Target:** 10 or more in the window that ends on 2026-12-23, the plan's phase 1 signal; fewer is
its kill criterion.[^plan] Recommended: 10 or more in every later window too, until the owner sets
a higher target from the first two values.

**Proves:** UC-01, UC-02

**Value now:** not measured (2026-12-09).

- **Definition and formula:** the rise of `pagesChangedCount` (DATA-03) over a window: its reading
  on the window's last day minus its reading on the first, the first reading being 0 on install.
  The content script adds one on each page load on which at least one of No Sale's rules
  matched:[^architecture] an Amazon product page with a sale from phase 1, with its deal badges
  and timers from phase 3, and from phase 4, recommended, a search page whose cards carried
  framing, the card rules being asked as the product page's are. A page with no sale does not
  move it, nor does a product page whose only framing is in its carousels: their rules hide other
  products' savings and are not asked (the architecture's DV-09, 2026-12-13; a call made for the
  owner, open for their word).
- **Unit and window:** page loads changed, summed over a window of 14 days. Not distinct products
  and not decisions: a reload counts again, two tabs loading at once can lose one, and a page whose
  only framing is in the closed "Used" row counts, as the architecture's blind spots
  say.[^architecture]
- **Data source, and where it is computed:** `pagesChangedCount` in `chrome.storage.local`, in the
  owner's Chrome profile, written by the content script from phase 1. In phase 1 the owner reads it
  with DevTools on an Amazon tab, the console's context set to No Sale, with
  `await chrome.storage.local.get("pagesChangedCount")`, the reading the end-to-end test makes (the
  architecture's open item 5); from phase 2 it is the popup's count, [6] of SC-03.[^wireframes] A
  window's value is the difference of two readings, worked out by the owner on the kill date;
  nothing leaves the machine. The counter itself is held by EV-05 in `make gate`: one after a sale
  page on a fresh profile, none after the page with no sale.
- **Leading or lagging, the target, and why:** lagging: it moves only as the owner shops, and it is
  read every 14 days. Between readings, steer by DR-02 and GR-03, which show in the week they
  happen. The target is the plan's own number, a floor well under the five to fifteen product pages
  a day the users expect in December (guess),[^users] so a window under it means No Sale was off,
  removed, or no longer matching Amazon's pages, not a quiet week.
- **What gaming it looks like, and the guardrail against that:** reloads and reopened tabs; rules
  widened until they match pages with no sale, counted with no saving hidden; a script that hides
  the framing after load, counting a page whose saving was read first. EV-03 fails a rule that
  matches the product's own part of the page with no sale, or anything there outside its
  carousels; the rules' NS-01 test fails a carousel rule that counts a page, and EV-05 a count that
  moves on that page; GR-03 fails framing on screen at
  the first paint; and DR-01 is read beside it, since a count that rises while nothing is ever left
  unbought counts pages, not decisions. Reloads stay unguarded: the owner is the only reader and
  the target is a floor, as the architecture accepted.[^architecture]
- **What decision changes when it moves:** on 2026-12-23, under 10 is the plan's kill criterion,
  and the owner says iterate or sunset; 10 or more, with DR-01 at 1 or more, takes the work to the
  next phase.[^plan] In a later window, a count that stops rising while the owner says they shopped
  on Amazon in Chrome is the architecture's first sign that Amazon renamed a class: the saver runs
  again and the rules are fixed before the next slice. From phase 4, a fall in product pages is
  read with DR-03, whose aim is fewer of them; the search pages No Sale changes count instead.

## Drivers

Each driver supports NS-01: it is a lever on the north star, or the check that the north star's
pages are decisions changed.

### DR-01: Sale items left unbought

**Supports:** NS-01
**Proves:** UC-01

**Value now:** not measured (2026-12-09).

- **Definition and formula:** the products the owner opened on a sale page with No Sale on in a
  window, thought of buying, and did not order in it: the owner's list of them at the kill date,
  less every item on it that their Amazon order history shows ordered in the window.
- **Unit and window:** products, each counted once however often its page was opened, per window
  of 14 days. A different unit from NS-01's page loads, on purpose: this one counts decisions.
- **Data source, and where it is computed:** the owner's own record: their list, kept as they shop
  or made at the kill date from memory and Chrome's history, and the orders page of their Amazon
  account. No Sale stores none of it, since a product and the time of a visit are what it never
  keeps (P-03, [SEC-01](/audit/security.md)). The owner counts by hand on the kill date.
  Recommended: the number goes into the plan's Beliefs table, under "What the user did" on B-01's
  row, which the plan keeps for it.[^plan]
- **Leading or lagging, the target, and why:** lagging: the confirmation that NS-01's pages were
  decisions changed, read once a window. Target: 1 or more in the window to 2026-12-23, the second
  half of the plan's phase 1 signal.[^plan] No higher target: more left unbought is not better in
  itself, since the promise is a decision on the price, and buying less is AP-02's wish, which No
  Sale refuses.[^users]
- **What gaming it looks like, and the guardrail against that:** counting things never wanted; not
  shopping at all; and the worst, a price hidden by No Sale that sends the owner away from a page, a
  failure that would read as success. GR-01 holds the price paid; NS-01 at its floor shows the
  owner shopped; and since the owner is also the builder (guess),[^users] an interview with a
  shopper who is not replaces this count's word with theirs (the users' open item 9).
- **What decision changes when it moves:** 0 on 2026-12-23, with NS-01 at 10 or more, puts B-01 in
  doubt: the saving was not what decided, or something left on the page still pulls, such as phase
  3's badges and timers; the owner says iterate or sunset. 1 or more holds B-01 for the owner, and
  the work goes on.

### DR-02: Longest stretch switched off

**Supports:** NS-01
**Proves:** UC-04

**Value now:** not measured (2026-12-09); there is no switch before phase 2.

- **Definition and formula:** from phase 2, the longest unbroken time No Sale's switch was off
  since install: the largest, over every stretch off, of the time it was turned back on (or of the
  reading, while it is still off) minus the time it was turned off. Beside it, the times it was
  turned off in a window: the rise of that count between two readings.
- **Unit and window:** hours, for the longest stretch since install, read on each kill date from
  2027-01-06; turns off, a count, per window of 14 days.
- **Data source, and where it is computed:** DATA-04, the switch with since when, in
  `chrome.storage.local`, from phase 2, shown in the popup as "Off for 2 days, 3 hours." ([4] of
  SC-03).[^wireframes] As the architecture draws DATA-04, it keeps only when the stretch in
  progress began,[^architecture] so the longest stretch and the turns off are lost once the switch
  is back on. Recommended: phase 2 adds two numbers to DATA-04, the longest stretch off in hours and
  the times turned off, numbers only like the count, and the popup shows nothing more. Before phase
  2 there is no switch: No Sale turned off or removed at `chrome://extensions` shows only as NS-01
  not rising, and in what the owner says.
- **Leading or lagging, the target, and why:** leading: a stretch shows in the popup the day it
  happens, before NS-01 falls at the next reading. Target: under 24 hours, the plan's phase 2
  signal ("turns it back on within a day"); over 72 hours, more than three days in a row, is its
  kill criterion, with No Sale removed from Chrome.[^plan] Some turns off are expected: B-04 says
  the owner will sometimes need the "was" price.
- **What gaming it looks like, and the guardrail against that:** never turning it off reads as
  perfect while the switch goes unused; removing No Sale instead of switching it off records no
  stretch at all. Removal shows in NS-01 and is in the plan's kill criterion; no turn off across
  windows is read as B-04 not borne out, a finding about the switch, not a pass.
- **What decision changes when it moves:** a stretch over 72 hours, or No Sale removed, is phase
  2's kill criterion on 2027-01-06, and the owner says iterate or sunset. Stretches under a day,
  with some turns off, hold B-04: the switch stays, and nothing shows the saving on hover or on a
  click. No turn off in two windows: B-04 does not hold, and the switch need not grow.

### DR-03: Product pages opened per search

**Supports:** NS-01
**Proves:** UC-03

**Value now:** not measured (2026-12-09); its counts come with phase 4.

- **Definition and formula:** from phase 4, in a window, the rise of the count of product pages
  opened from an Amazon search page, divided by the rise of the count of searches. Recommended: a
  search is any load of a search results page, the next page of the same results included, so
  that no query is ever stored.
- **Unit and window:** product pages per search, a ratio of two counts of page loads, per window of
  14 days.
- **Data source, and where it is computed:** the two counts phase 4 adds to DATA-03, "the searches
  and the product pages opened from them";[^architecture] neither exists yet, and how the content
  script tells that a product page came from a search is phase 4's to design, storing no address.
  The popup shows them as two plain numbers under the page count (the wireframes' open item
  10);[^wireframes] the owner works out the ratio on the kill date.
- **Baseline:** none, and none can be taken today. The plan's signal is fewer product pages per
  search "than before",[^plan] and no before is measured. Recommended: phase 4 ships the two counts
  first and runs one window with the card rules not yet in the stylesheet; that window is the
  baseline, and the card rules land after it. This changes phase 4's order, the owner's call.
- **Leading or lagging, the target, and why:** leading for B-03: it moves within days of the card
  rules. Target: below the baseline window's ratio, the plan's "fewer"; no number until the
  baseline is measured. It supports NS-01 though it lowers part of it: a product page opened for
  its saving alone is a decision the urge made before the price was read, and B-03 says hiding the
  cards' framing removes those. Fewer of them lowers the product pages in NS-01, by design; the
  search pages No Sale changes count in NS-01 from phase 4.
- **What gaming it looks like, and the guardrail against that:** fewer pages opened because cards
  lost their price paid, a failure that GR-01 holds through EV-10; fewer because the owner searched
  less or moved to Amazon's app, which the ratio, not a count of pages opened, takes out; product
  pages counted that No Sale did not change. The plan's other phase 4 kill criterion, switched off
  on search pages more than twice, cannot be told from DR-02's turns off, since No Sale never
  stores which page it was switched off on: the owner reports it.
- **What decision changes when it moves:** lower than the baseline on 2027-02-03: B-03 holds and
  the card rules stay. Not lower: B-03 does not hold for the owner; phase 4 is second in the plan's
  cut order, and the owner decides whether to keep it.[^plan]

### DR-04: Weekly users in the Chrome Web Store

**Supports:** NS-01
**Proves:** UC-05

**Value now:** not measured (2026-12-09); there is no listing before phase 5.

- **Definition and formula:** the store's own count of No Sale's weekly users, as its developer
  dashboard shows it on the day of the reading. The store's number, with no formula of the
  project's.
- **Unit and window:** users as the store counts them, over the store's own week; read weekly from
  publication, and against the target on 2027-03-17.
- **Data source, and where it is computed:** the Chrome Web Store's developer dashboard, from phase
  5. The store counts its own installs, so nothing leaves a shopper's browser through No Sale. The
  audit read the dashboard's privacy tab, not its statistics,[^compliance] so where the count sits
  and how the store defines a weekly user are phase 5's to read there.
- **Leading or lagging, the target, and why:** lagging: it moves weeks after publication. Target:
  10 or more by 2027-03-17, the plan's phase 5 signal; fewer is its kill criterion.[^plan] It
  supports NS-01 because NS-01 is counted only in the owner's Chrome: nothing of a store shopper's
  reaches the owner, the boundary P-02 marks.[^users] Weekly users is the store shopper's "keeps it
  on", the nearest stand-in for NS-01 beyond the owner.
- **What gaming it looks like, and the guardrail against that:** the owner's own profiles, friends
  asked to install, a listing that promises more than No Sale does, whose installs are removed
  within the week. Recommended: the owner's own installs are counted out at each reading. GR-02
  holds the listing to the code: from phase 5, EV-11 fails a privacy policy that claims what the
  code does not do.
- **What decision changes when it moves:** under 10 on 2027-03-17, or the listing refused for a
  reason No Sale cannot change, is phase 5's kill criterion: the listing goes, and No Sale stays the
  owner's. 10 or more holds B-05, and another shop or browser becomes a candidate for a plan of its
  own.

## Guardrails

A guardrail is a line NS-01 must not be bought across. The gate's eval categories EV-01 to EV-07
are their evidence from phase 1, and EV-09 to EV-11 join as their phases come: each case runs on
every push, in `make gate`, the pre-push hook and CI, and one that fails blocks the push and the
merge. Two of the three also have a live count, from the pages the owner sends back.

### GR-01: Pages with the price paid hidden or changed

**Supports:** NS-01
**Proves:** UC-01, UC-02, UC-03

**Value now:** not measured (2026-12-09); the cases come with phase 1.

- **Definition and formula:** the pages on which No Sale hid, moved or changed the price the
  shopper pays. In the gate, the saved pages on which an EV-01 case fails (a rule matches
  `.priceToPay` or what holds it; in Chromium the price paid is not visible, or its text differs
  from the saved page's) or an EV-03 case fails (a rule matches the page with no sale, or a block
  whose price paid was removed); from phase 4, a card that loses its price paid (EV-10). Live, the
  pages the owner finds so in their Chrome, each saved and sent back.
- **Unit and window:** pages: in the gate, per run, over every saved page; live, per window of 14
  days.
- **Data source, and where it is computed:** the verdicts of EV-01 and EV-03 in `make gate` from
  phase 1, and of EV-10 from phase 4, in `tests/sale-framing-rules.test.ts` and
  `tests/extension.e2e.ts` as the architecture names them;[^architecture] live, each page the owner
  sends back, saved with the saver under `tests/pages/` (DATA-05). Recommended: its entry in
  `tests/pages/index.json` says when it was sent back and what it showed, so the live count is read
  from the repository, dated.
- **Leading or lagging, the target, and why:** the gate's cases lead: they run on every push,
  before a build reaches the owner's Chrome. The live count lags. Target: 0, always. By the plan's
  first invariant a price hidden or wrong is a failure, and the plan kills phase 1 on one such page
  and phase 4 on one search page that lost its price paid.[^plan]
- **What gaming it looks like, and the guardrail against that:** a failing case weakened, or its
  saved page dropped, to turn the gate green, which `AGENTS.md`'s working rule 4 forbids without
  the reason in the same change; and the cheap way to 0, rules that fail open everywhere and hide
  nothing, which sends NS-01 to 0 too: the two are read together.
- **What decision changes when it moves:** a failing case: no push and no merge. One live page: the
  plan's kill criterion for the phase in progress, and the owner decides; at the least, the page
  becomes a case seen to fail, the rule is fixed, and the gate is green before No Sale is loaded
  again.

### GR-02: Ways out of the browser

**Supports:** NS-01
**Proves:** UC-01, UC-04, UC-05

**Value now:** not measured (2026-12-09); the cases come with phase 1.

- **Definition and formula:** the violations that EV-06 and EV-07 find in a gate run, and from
  phase 5 EV-11's: in `src/`, a use of `localStorage`, `fetch`, `XMLHttpRequest`, `WebSocket` or
  `sendBeacon`; a manifest that asks for more than `storage`, has a `host_permissions` key, or
  matches more than `https://www.amazon.com/*`; an entry under `dependencies` in `package.json`; a
  saved page with a name greeting or a delivery line; from phase 5, a store package other than the
  one the gate tested, or a privacy policy that claims what the code does not do.[^architecture]
- **Unit and window:** violations, per gate run.
- **Data source, and where it is computed:** the verdicts of EV-06 (`tests/saved-pages.test.ts`),
  EV-07 (`tests/extension-package.test.ts`) and from phase 5 EV-11, in `make gate` and in CI, with
  CI's `npm audit` beside them.
- **Leading or lagging, the target, and why:** leading: it is checked on every push, before any
  build reaches a Chrome. Target: 0, always, the plan's invariants "Nothing leaves the browser" and
  "No personal data in the repository".[^plan] There is no live count: a way out the gate misses
  cannot be seen from the owner's Chrome, which is why this guardrail lives in the gate alone.
- **What gaming it looks like, and the guardrail against that:** it is the line the north star's
  own measurement must not cross, since the easy way to read NS-01 for every shopper is to send it
  home. Past the list: a way out it does not name, such as an image whose address carries data, or
  a permission added for a later phase. A new way out is added to EV-07's list in the change that
  finds it; Chrome refuses remote code ([SEC-03](/audit/security.md)); a permission beyond
  `storage` widens Chrome's install warning ([ARCH-06](/audit/architecture.md)) and goes through
  the architecture's register and the owner.
- **What decision changes when it moves:** any violation: no push and no merge. A permission a
  slice truly needs, such as the `scripting` of the architecture's alternative for the phase 2
  switch, is the owner's call, recorded in the register before EV-07 changes.

### GR-03: Sale framing on screen

**Supports:** NS-01
**Proves:** UC-01, UC-02, UC-03

**Value now:** not measured (2026-12-09); the cases come with phase 1.

- **Definition and formula:** the pages on which sale framing was on screen at any moment. In the
  gate, the saved sale pages on which an EV-02 case fails (a "was" price, a share saved or a
  struck-through price under the product page's blocks is matched by no rule, or is visible after
  load, in any copy) or an EV-04 case fails (a framing element is visible when the parser inserts
  it, or at the first frame); from phase 3, EV-09's badges, timers and redraws; from phase 4,
  EV-10's cards. Live, the pages the owner sends back with any of it showing.
- **Unit and window:** pages: in the gate, per run, over every saved sale page; live, per window of
  14 days.
- **Data source, and where it is computed:** the verdicts of EV-02 and EV-04 in `make gate` from
  phase 1, EV-09 from phase 3 and EV-10 from phase 4;[^architecture] live, the pages sent back,
  recorded as GR-01's are.
- **Leading or lagging, the target, and why:** the gate's cases lead; the live count lags. Target:
  0 in every gate run. Live, 2 or fewer in a window, since the plan's phase 3 kill criterion is
  "more than two pages the owner sends with sale framing still showing".[^plan] Not 0 live: a page
  No Sale does not recognise is left as Amazon sent it, by the plan's first invariant, and a miss
  is the price of never hiding a price paid. The users' "one sale page in ten" stays a guess with
  no source to count it (see "Considered and rejected").[^users]
- **What gaming it looks like, and the guardrail against that:** framing hidden after load by a
  script, which passes a check made after load and fails EV-04, the reason the architecture checks
  the first paint (DV-02); rules widened until nothing shows, which GR-01 catches when they reach
  the price paid; pages not sent back, which leaves NS-01 to fall if the owner turns No Sale off
  over misses.
- **What decision changes when it moves:** a failing case: no push and no merge. A page sent back:
  a new saved page, a case seen to fail, then the rule. More than two in a window during phase 3:
  the plan's kill criterion, and the owner decides. A page that shows Amazon renamed a class: the
  saver runs again on the pages of every phase.

## Considered and rejected

| Considered | Why it was rejected |
|---|---|
| Installs from the store | A vanity count: an install says nothing about use. DR-04 counts who keeps it |
| Amazon pages opened, all of them | Page views: it counts the owner's browsing, not decisions made without the saving, and needs the content script to count pages it does not change |
| Framing elements hidden, per page or in total | A count of what the system does; it rises with broader rules, the road to a price hidden (GR-01) |
| Model calls, tokens, "AI interactions" | No Sale calls no model[^plan] |
| Money saved, or not spent | It turns not buying into a saving to chase, which the users and the wireframes cut,[^users] and it needs prices stored, which No Sale never keeps |
| The owner's satisfaction, asked, or a star rating | Uninstrumented, and the builder's own view of their own work; the kill dates ask about behavior instead (NS-01, DR-01) |
| The store's rating and reviews | Few, slow and easy to game; a listing that disappoints shows in DR-04 anyway. Read, not tracked |
| Time on a product page, or time to decide | Needs the time of each visit, which No Sale never keeps (P-03), and nothing leaves the browser to work it out elsewhere |
| Purchases made, or money spent, from the order history | Buying less is not the promise, it is AP-02's wish; DR-01 counts the decisions the saving no longer made |
| The share of sale pages No Sale missed, live | No source: No Sale cannot see a sale it did not recognise without a script that reads the page's text, which the architecture keeps out. GR-03 counts the misses the owner meets instead |
| Days used, or days in a row | Needs the date of each use stored, a time of a visit, which No Sale never keeps |
| Any telemetry: a heartbeat, error reports, a renamed-class alarm from shoppers' Chrome | Nothing leaves the browser, the plan's invariant[^plan] |

## Dashboard and alert mapping

No Sale has no dashboard of its own and gets none: a dashboard would need the numbers somewhere
other than the owner's machine. The panels are the popup, the gate's output and the store's
dashboard; `make trace` prints the tree of these metrics, and the review page (`make review`) shows
this document.

| Metric | Panel: where it is read | Alert: what calls for a decision | When |
|---|---|---|---|
| NS-01 | Phase 1: DevTools on an Amazon tab, in No Sale's context. From phase 2: the popup's count, [6] of SC-03 | Under 10 in a window, the plan's kill criterion; recommended, a week with no rise while the owner shopped | Each kill date; from phase 2, whenever the popup opens |
| DR-01 | The owner's list and their Amazon orders page | 0 on 2026-12-23, read with NS-01 | Each kill date |
| DR-02 | The popup's "Off for ..." line, [4] of SC-03, and the two numbers recommended for DATA-04 | A stretch over 72 hours, or No Sale removed, the plan's kill criterion | Whenever the popup opens; each kill date from 2027-01-06 |
| DR-03 | The popup's two phase 4 counts | A window at or above the baseline window's ratio | 2027-02-03 |
| DR-04 | The store's developer dashboard | Under 10 on 2027-03-17, the plan's kill criterion | Weekly from publication |
| GR-01 | `make gate`, the pre-push hook and CI's checks job; `tests/pages/index.json` for pages sent back | A failing EV-01, EV-03 or EV-10 case blocks the push and the merge; one live page is the plan's kill criterion | Every push; each kill date |
| GR-02 | `make gate`, the pre-push hook and CI's checks job | A failing EV-06, EV-07 or EV-11 case blocks the push and the merge | Every push |
| GR-03 | `make gate`, the pre-push hook and CI's checks job; `tests/pages/index.json` for pages sent back | A failing EV-02, EV-04, EV-09 or EV-10 case blocks the push and the merge; more than 2 pages sent back in a window is phase 3's kill criterion | Every push; each kill date |

## Open to the owner

Each item is a call this draft took where the documents are silent, for your word on the review
page.

1. **The north star.** Recommended: the plan's own phase 1 count, sale pages changed per window,
   as NS-01. The alternative, things left unbought, is DR-01 instead, since buying less is not the
   promise.
2. **Targets after the first window.** Recommended: the plan's floor of 10 in every window, until
   the first two values let you set a higher one.
3. **Where DR-01's number is written.** Recommended: the plan's Beliefs table, under "What the user
   did", at each kill date.
4. **Two numbers for the switch, phase 2.** Recommended: DATA-04 gains the longest stretch off in
   hours and the times turned off, so that DR-02 can be read at all; the architecture records it
   when phase 2 starts.
5. **DR-03's baseline, phase 4.** Recommended: the two counts ship one window before the card rules,
   so that "fewer than before" has a before. It changes phase 4's order.
6. **Pages sent back.** Recommended: each one's entry in `tests/pages/index.json` says when it was
   sent back and what it showed, the live source of GR-01 and GR-03.
7. **The computations.** Recommended: phase 1 writes the attested computations, one for the
   DevTools reading of `pagesChangedCount` and one for the gate's verdicts by eval category, each
   with its executor and attester under `docs/`, before the reading of 2026-12-23. Until then
   nothing here can be written as measured.
8. **The north star has no panel in phase 1.** Its reading is DevTools, as the architecture's open
   item 5 describes, unless phase 2's popup is built before 2026-12-23.
9. **The miss you accept.** GR-03's live target follows the plan's phase 3 kill criterion, 2 or
   fewer pages sent back a window; the users' one sale page in ten stays a guess, with nothing that
   could count it.
10. **The store's weekly users.** Recommended: your own installs counted out at each reading.
11. **The architecture's traceability matrix** names the plan's signals in its Metric column until
    these ids exist; it can now take NS-01 and DR-01 for UC-01, NS-01 and GR-03 for UC-02, DR-03
    for UC-03, DR-02 for UC-04 and DR-04 for UC-05, in the next change to it.

[^plan]: The plan
[^users]: The users
[^wireframes]: The wireframes
[^architecture]: The architecture
[^compliance]: "Audit: compliance"
