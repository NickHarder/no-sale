---
type: Plan
title: "No Sale: the plan"
description: The plan for a Chrome extension that shows Amazon's sale price as the price and hides the "was" price and the savings, tracer bullet first.
tags: [plan]
status: stable
generated: { by: claude-code/2.1.340, at: 2026-12-13T03:30:18Z }
sources:
  - id: brief
    resource: The owner's brief, typed at the kickoff on 2026-12-09 at 16:32 UTC
    title: The kickoff brief
  - id: answers
    resource: The owner's answers to the kickoff's four questions, 2026-12-09
    title: The kickoff answers
  - id: probe
    resource: A probe run in the kickoff's cloud container on 2026-12-09, with Playwright 1.63.0 and its Chromium
    title: The extension probe
verified:
  - { by: human:nickharder, at: 2026-12-09T17:05:44Z }
approved_sha256: 3cda70706ead5b16b5e97b52687d5ac5c95e9fce6f800c117da2ed8735dddfa8
---

# No Sale: the plan

## Context

The owner's brief, as typed: "No sale extension. Shows price of sale as regular price and doesn't
show "savings" etc so you evaluate if the price is worth it to you without the "I have to buy it ik
saving so much"".[^brief]

The problem it is for is [PS-01](/PROBLEM.md): a shopper decides whether to buy by how much they
seem to save, not by whether the price is worth it to them.

There is no deadline. The owner chose "No fixed date": the first kill date is two weeks out,
2026-12-23, and each later phase's is set from the one before it.[^answers] Times are in
America/Chicago, the zone of the owner's commits (−0600 and −0500 in the kit's history).

What was verified before planning:

- The project was rendered from the kit at v0.43.0 (`.copier-answers.yml`) as TypeScript only, with
  no Python and no eval harness (`scripts/kit.conf`: `EVALS=0`); `make bootstrap` then `make gate`
  were green, with the checks `ts-types`, `ts-lint` and `ts-unit`.
- Node v22.23.5 and npm 10.9.9 are in the build container.
- Playwright 1.63.0's Chromium, headless, loads an unpacked Manifest V3 extension, runs its content
  script on a page served at `https://www.amazon.com/dp/…` through `context.route`, and the script
  reads and writes `chrome.storage.local`: a probe removed a struck-through "List Price: $29.99"
  and left "$19.99".[^probe] The end-to-end test can therefore run the real extension in CI, on
  saved pages, without touching Amazon.
- `https://www.amazon.com/` answered 200 from the build container on 2026-12-09. Whether a product
  page answers with its content or with a captcha is the audit's to find out.

## Decisions locked with the owner (2026-12-09)

| Decision | Choice |
|---|---|
| Browser | Chrome desktop, Manifest V3, which Edge, Brave and Arc also run; Firefox and Safari not now[^answers] |
| Who it is for | The owner first, then a Chrome Web Store listing as a later slice[^answers] |
| First shop | Amazon[^answers] |
| Deadline | None fixed; the kill dates start two weeks out, on 2026-12-23[^answers] |
| Stack | TypeScript, held to the kit's strict rules (`tsc`, Biome, vitest), with no model call and no server |
| CI | GitHub Actions |
| Repository | A new one, which the owner creates ("I will create a new repo")[^brief] |

## Invariants

- **The price the shopper pays is always shown, exactly as the shop shows it.** The extension
  removes the framing around a price, never the price itself, and never changes a number. A page it
  does not recognise is left as it was: a sale left showing is a miss, a price hidden or wrong is a
  failure.
- **Nothing leaves the browser.** No server, no account, no analytics; the only storage is
  `chrome.storage.local`, on the owner's machine.
- **The extension asks only for what a phase needs:** the pages of the shops it works on and local
  storage, never every site.
- **No personal data in the repository.** A saved page is trimmed to what a test needs and stripped
  of names, addresses, orders and account details before it is committed.
- **The extension never says there is a sale.** No badge, count or colour on a sale page: that
  would put the saving back in front of the shopper.

## Requirements

| Requirement | Status | Where | Proof |
|---|---|---|---|
| A browser extension: "No sale extension", in Chrome on the desktop | Met | Phase 1 | `make gate`'s `ts-e2e` check loads the built extension in Chromium; the owner's own load in Chrome is still to come |
| "Shows price of sale as regular price", first on Amazon's product pages | Met | Phase 1; Phase 3 when the page changes | EV-01 and EV-03 on six saved product pages: the price paid is shown, unchanged, and the product's part of a page with no sale is left as sent |
| "doesn't show "savings" etc": the "was" price and the amount saved | Met | Phase 1 | EV-02 and EV-04: no "was" price, share saved or struck-through price at insertion, at the first frame or after load |
| The "etc": the rest of the sale framing (deal badges, countdowns, coupons) | Met differently: deal badges, search cards and every carousel's savings, sponsored or not, are hidden (the owner's "hide sponsored savings too", 2026-12-13, DV-09); coupons stay as Amazon shows them (the owner's "keep coupons visible", 2026-12-13, DV-06), and no countdown or "% claimed" bar was live to save (DV-07) | Phase 3; Phase 4 for search results | EV-09 and EV-10 |
| "so you evaluate if the price is worth it to you": the owner decides on the price | Owner to do | Phase 1, its signal | The owner's own shopping, read at each kill date |
| "Me first, then the store": a Chrome Web Store listing | Owner to do | Phase 5 | The listing live |

## Gates

Work proceeds as a ladder of gates. Each gate is driven by one skill and produces its artifact. The
next gate does not start until that is committed.

| Gate | Skill | Artifact |
|---|---|---|
| 0 | `kickoff` | `docs/PROBLEM.md`, and `docs/PLAN.md` with this ladder and its Requirements table |
| 1 | `audit-codebase` | `docs/AUDIT.md` (**hard gate**: no product code before it): what the extension builds on, which is Amazon's product and search pages (where each sale's "was" price, savings, badges and timers sit in the markup, from saved pages), Chrome's Manifest V3 rules for content scripts, permissions and storage, the Chrome Web Store's policies and fee, and the starter project |
| 2 | `define-personas` | `docs/USERS.md` |
| 3 | `sketch-wireframes` | `docs/WIREFRAMES.md`: a product page as the extension leaves it, a search page as it leaves it, and the toolbar popup |
| 4 | `plan-architecture` | `docs/ARCHITECTURE.md` |
| 5 | `define-key-metrics` | `docs/KEY_METRICS.md` |
| 6 | the build, its case first | The tracer bullet: one feature, end to end, with its test and its eval case, gate green. Adjusted: the eval case is a saved-page case run by vitest and Playwright, not a YAML case of `write-evals`, which is not run: the eval harness is the Python layer's, made for model calls, and this project has neither |
| 7 and on | the build, its case first | Vertical slices, one at a time, each with its saved-page cases |

## Phases

### Phase 1: Tracer bullet: an Amazon product page shows the price, without its "was" price or savings

The one feature: on an Amazon product page with a sale, the struck-through "List Price", "Typical
price" or "Was" price and the "-23%" or "Save $X (23%)" text are gone, and the price paid stays as
Amazon shows it. It crosses every layer the project has: the page as input, the rule that finds the
sale framing, the page as output, local storage (a silent count of pages changed, for the signal),
the Manifest V3 build, one unit test and one saved-page case, the gate, CI, and the path to the
owner's Chrome (load unpacked). The architecture may rename the files.

- **Tests and eval cases (written first):** `tests/sale-framing.test.ts`, on each saved page: the
  price paid is present, with the same text as before; no "was" price and no amount or share saved
  is left. A wrong answer first: a product page with no sale, and a page whose price block the rule
  does not recognise, come out exactly as they went in. `tests/extension.e2e.ts`: Playwright opens
  Chromium with `dist/` loaded, serves a saved page at its Amazon address, checks the same on the
  real page, and checks that the count in `chrome.storage.local` went up by one.
- **Files:** `manifest.json`; `src/sale-framing.ts` (finds and removes the sale framing in a
  product page's price block); `src/content-script.ts` (runs it once the page is ready, counts the
  page); the build that writes `dist/`; `tests/pages/` (two or three saved Amazon product pages,
  trimmed); `scripts/checks.conf` (the end-to-end check); the CI job's Chromium.
- **Verify:** `make gate` (the end-to-end check among its tests); then, in the owner's Chrome, an
  Amazon sale page shows one price and no "List Price", "Typical price" or percentage.
- **Effort:** about 6 hours
- **Cost:** $0, no model calls
- **Belief tested:** B-01
- **Signal:** the owner leaves it on while shopping: the local count of Amazon pages changed
  reaches 10, and at least one item the owner looked at on sale was not bought.
- **Kill criteria:** on 2026-12-23, fewer than 10 pages changed in the owner's Chrome, or one page
  where it hid or changed the price paid.
- **You act:** create the empty repository on GitHub and add it to the session, or say that the agent creates it (an account)
- **You act:** save two or three Amazon product pages with a sale, signed out, only if the audit gets a captcha from the build container (on your machine, in chrome)
- **You act:** load `dist/` unpacked in your Chrome and leave it on while you shop (on your machine, in chrome)
- **You act:** on 2026-12-23, read the count and say scale, iterate or sunset (a decision)

### Phase 2: A switch in the toolbar: off, on, and how many pages it changed

The popup turns the extension off and on, for every shop or for Amazon alone, says how long it has
been off, and shows how many pages it changed. It never appears on its own and never badges a page.

- **Tests and eval cases (written first):** with the switch off, a saved sale page comes out
  exactly as it went in, end to end; turned back on, the next page is changed; the count shown is
  the count stored.
- **Files:** `src/popup.html`, `src/popup.ts`, `src/settings.ts` (the switch and the count, in
  `chrome.storage.local`); `manifest.json` (the action); `src/content-script.ts` (reads the switch).
- **Verify:** `make gate`; in the owner's Chrome, the switch turns a sale page back to Amazon's own
  and back again on reload.
- **Effort:** about 4 hours
- **Cost:** $0, no model calls
- **Belief tested:** B-04
- **Signal:** the owner turns it off now and then to see a "was" price, and turns it back on within
  a day.
- **Kill criteria:** on 2027-01-06, it has been left off for more than three days in a row, or
  removed from Chrome.
- **You act:** the popup's words and look (a creative call)

### Phase 3: The rest of the sale framing on a product page

The "etc" of the brief, on Amazon's product page: deal badges ("Limited time deal", "Deal of the
Day"), countdowns and "% claimed" bars, coupon savings ("Save 20% with coupon"), and the same
framing again after the shopper picks another size or colour.

- **Tests and eval cases (written first):** one saved page for each kind of framing the audit
  found, with a wrong answer first: a badge that is not about a sale (for example "Amazon's
  Choice") stays; after a size or colour is picked in the end-to-end test, no framing is back.
- **Files:** `src/sale-framing.ts` (the new kinds); `src/content-script.ts` (watches the price
  block for changes); `tests/pages/`.
- **Verify:** `make gate`; in the owner's Chrome, a lightning deal's page shows no timer, no bar
  and no badge.
- **Effort:** about 4 hours
- **Cost:** $0, no model calls
- **Belief tested:** B-02
- **Signal:** the count keeps its pace, and the owner sends no page where a badge or timer showed
  through.
- **Kill criteria:** on 2027-01-20, more than two pages the owner sends with sale framing still
  showing, or one with a price paid hidden.
- **You act:** which badges count as sale framing and which stay (a creative call)

### Phase 4: Amazon's search results and listing cards

The struck-through prices, percentages and deal badges on the cards of search results, carousels
and "Customers also bought", so that the eye is not sorted by the saving before a page is open.

- **Tests and eval cases (written first):** a saved search page: each card keeps its price paid and
  loses its "was" price, percentage and deal badge; a sponsored card and a card with no sale are
  left as they were; cards loaded as the page scrolls are changed too.
- **Files:** `src/listing-cards.ts`; `manifest.json` (Amazon's search pages); `tests/pages/`.
- **Verify:** `make gate`; in the owner's Chrome, a search for something on sale shows no
  struck-through price.
- **Effort:** about 4 hours
- **Cost:** $0, no model calls
- **Belief tested:** B-03
- **Signal:** the owner leaves it on for search pages, and opens fewer product pages per search
  than before (the local count of searches and pages opened from them).
- **Kill criteria:** on 2027-02-03, it was switched off on search pages more than twice, or one
  search page lost a price paid.

### Phase 5: The Chrome Web Store listing

The extension, as it stands, published for other shoppers: the listing's text, screenshots, the
privacy policy (nothing leaves the browser), and the reason for each permission.

- **Tests and eval cases (written first):** the package the store receives is the one the gate
  tested (built from the same commit, its manifest's permissions no more than the phases need); the
  privacy policy's claims hold against the code (no network call in `src/`).
- **Files:** `store/listing.md`, `store/privacy-policy.md`, `store/screenshots/`; the packaging
  step in CI.
- **Verify:** `make gate`; the store's review accepts the package.
- **Effort:** about 4 hours, and the store's review time
- **Cost:** the store's one-time developer fee, which the audit reads from the store's own page;
  no model calls
- **Belief tested:** B-05
- **Signal:** shoppers who find the listing install it and keep it: the store's count of weekly
  users.
- **Kill criteria:** on 2027-03-17, fewer than 10 weekly users in the store's own count, or the
  listing refused for a reason the extension cannot change.
- **You act:** register as a Chrome Web Store developer and pay its fee (an account, paid)
- **You act:** the listing's words and screenshots (a creative call)
- **You act:** publish the listing (a release)

## Beliefs

| Id | Belief | Because | Phase | What the user did | Revised to |
|---|---|---|---|---|---|
| B-01 | We believe that showing only the price paid, with no "was" price and no savings, on Amazon's product pages, for the owner, will cause them to decide on the price alone and to keep it on | they told us "I have to buy it ik saving so much"[^brief] | 1 | | |
| B-02 | We believe the badges and timers pull as hard as the saving, so that hiding them too keeps the decision on the price | the brief's "etc" (guess) | 3 | | |
| B-03 | We believe the urge starts in the search results, where struck-through prices sort the eye, so that hiding them there means fewer pages opened for the saving alone | (guess) | 4 | | |
| B-04 | We believe the owner will sometimes need the "was" price, and given a quick switch will turn it off for a moment rather than remove the extension | (guess) | 2 | | |
| B-05 | We believe other shoppers have the same urge and will install something that hides the saving | the owner's "then the store"[^answers] (guess) | 5 | | |

## Cut order

If time runs short, cut from the top. The last item left is the part that takes the pain of PS-01
away.

1. Phase 5, the store listing: other shoppers with PS-01 go unserved; the owner is still served.
2. Phase 4, search results: PS-01 is left at the first glance, before a page is open.
3. Phase 2, the switch: the owner removes the extension to see a "was" price, instead of pausing
   it; PS-01 is still served while it is on.
4. Phase 3, badges and timers: PS-01 is served only in part, the saving gone but the urgency left.
5. Never cut: phase 1, the price without its "was" price or savings on the product page, where the
   decision is made.

## Budget

| Phase | Dollars |
|---|---|
| 1 to 4 | $0: no cost, no model calls; CI on GitHub Actions within the account's free minutes |
| 5 | The Chrome Web Store's one-time developer fee, read from the store's page in the audit; no model calls |

## Verification

- `make gate`: the type check, the lint, the unit tests, the saved-page cases and the end-to-end
  test of the built extension in Chromium.
- A live check by the owner: `dist/` loaded unpacked in Chrome, an Amazon sale page shows one price
  and none of the framing the phase removes.

## Not doing, and why

- **Firefox and Safari:** the owner chose Chrome desktop first;[^answers] each is a later plan.
- **Shops other than Amazon:** the owner chose Amazon first;[^answers] another shop waits until the
  owner's own use shows where else the urge comes.
- **Saying whether a price is a good one** (price history, a "fair price"): that brings a comparison
  back, which is the framing the extension takes away.
- **Hiding the price itself:** the shopper must still judge the price; only the saving goes.
- **Any server, account or analytics:** nothing leaves the browser (the invariants).
- **The cart and checkout pages:** the decision is made on the product page; a "You saved" line
  at checkout comes after it.

[^brief]: The kickoff brief
[^answers]: The kickoff answers
[^probe]: The extension probe
