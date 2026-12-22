---
type: Architecture
title: "No Sale: the architecture"
description: How No Sale hides Amazon's sale framing with a stylesheet the manifest lists, written from one module of rules, counts the pages it changed in Chrome's own storage, and proves both in Chromium, tracer bullet first.
tags: [architecture]
status: draft
generated: { by: claude-code/claude-opus-5-6, at: 2026-12-22T19:48:33Z }
sources:
  - id: plan
    resource: /PLAN.md
    title: The plan
  - id: problem
    resource: /PROBLEM.md
    title: The problem
  - id: users
    resource: /USERS.md
    title: The users
  - id: wireframes
    resource: /WIREFRAMES.md
    title: The wireframes
  - id: audit
    resource: /AUDIT.md
    title: The audit
  - id: audit-architecture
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
  - id: conventions
    resource: /rules/typescript-conventions.md
    title: TypeScript conventions
  - id: probe
    resource: ../tools/probe-extension.ts
    title: The extension probes
  - id: package
    resource: ../package.json
    title: The project's package file
  - id: lock
    resource: ../package-lock.json
    title: The project's lock file
  - id: ci
    resource: ../.github/workflows/ci.yml
    title: The CI workflow
  - id: project-setup
    resource: ../.github/actions/project-setup/action.yml
    title: The project's CI setup
  - id: checks
    resource: ../scripts/checks.conf
    title: The project's own checks
---

# No Sale: the architecture

How No Sale is built: its parts, the boundaries between them, one request through all of them,
how each part is proven, and the order of the build. It draws on [the plan](/PLAN.md),
[the audit](/AUDIT.md), [the users](/USERS.md) and [the wireframes](/WIREFRAMES.md), and serves
one problem, [PS-01](/PROBLEM.md): a shopper who decides by the saving, not by the price.[^problem]

## How to read this

- **Locked, forced, recommended.** A decision the owner locked in the plan, or one the audit's
  findings forced, is restated with its evidence and not reopened. A call this draft took where
  the documents are silent says **Recommended**, and every one is listed under "Open to the owner"
  at the end, with the questions the users and the wireframes left open.
- **Ids.** This document defines four kinds: a capability (`CAP-`), a piece of data (`DATA-`), an
  eval category, which is a group of saved-page cases (`EV-`), and a deviation (`DV-`). The
  personas, use cases and moments are [the users'](/USERS.md), the screens
  [the wireframes'](/WIREFRAMES.md), the findings [the audit's](/AUDIT.md).
- **Files that do not exist yet** are named in backticks. The plan lets the architecture rename
  them.[^plan]

## Summary

No Sale is a Manifest V3 extension with no server, no account and no model call, so its
architecture is small: a stylesheet Chrome applies to Amazon's pages, one short content script, a
count in Chrome's own storage, and the build and tests that hold them. The key decisions, and what
drove them:

- **A stylesheet hides the framing, not a script.** On three live product pages the "was" price
  existed 0.7 to 1.2 seconds after the page started, and a script at the ordinary moment ran 1.2
  to 1.3 seconds after that ([PERF-01](/audit/performance.md)). Chrome applies a stylesheet listed
  in the manifest "before any DOM is constructed or displayed" ([ARCH-04](/audit/architecture.md)),
  so the shopper never reads "-40%". DV-01 records the change from the plan's script.
- **One module holds every selector.** The build writes the stylesheet from
  `src/sale-framing-rules.ts`, the content script asks the same selectors whether anything matched,
  and the unit tests check each one on trimmed saved pages: it matches the framing in every copy
  and never the price paid, `.priceToPay` (ARCH-01, ARCH-02, [DQ-03](/audit/data-quality.md)).
  Recommended: each rule hides nothing in a block whose price paid it cannot find, so the plan's
  "a page it does not recognise is left as it was" is written into the selector.
- **The script only counts.** At `document_idle` it reads whether any rule matched and adds one to
  a count in `chrome.storage.local` (ARCH-05, [SEC-04](/audit/security.md)). No service worker; no
  `host_permissions` key; `matches` names `https://www.amazon.com/*` (ARCH-06).
- **A bundling build.** A manifest content script cannot import (ARCH-03), so each entry becomes
  one classic script in `dist/`. Recommended: rolldown, already installed as Vite 8's bundler,
  called from one build script; esbuild would add a second bundler for the same output. Runtime
  dependencies stay at none (SEC-02).
- **Two kinds of test, one command.** vitest with happy-dom checks the selectors on saved pages;
  Playwright loads `dist/` in Chromium, serves a saved page at its Amazon address, and checks that
  the framing is hidden from the first paint and after load, that the price paid shows, and that
  the count rose by one. `make gate` runs both; CI installs Chromium in the project's setup action.

The tradeoffs. A stylesheet hides only what a selector can name: a badge told apart by its text
alone, in phase 3, needs a script and a choice between a flash and a badge held back. The tests
run on saved pages, never on Amazon, so a class Amazon renames passes every test and shows the
framing live; the extension then fails open, a miss and never a hidden price, and a count that
stops rising is the first sign. Matching all of `www.amazon.com` reaches pages phase 1 leaves
alone, so every selector is scoped to the product page's own blocks.

The tracer bullet is phase 1: an Amazon product page with a sale shows the price paid and nothing
beside it from the first paint, proven by `make gate`. Then phase 2's popup and switch, phase 3's
narrow watcher, phase 4's search cards, one vertical slice at a time. The owner decided coupons
and sponsored cards on 2026-12-13 (DV-06, DV-09); the badge list and the popup's words stay the
owner's to decide.

## Decisions

### Locked with the owner

The plan's locked decisions, restated. None is reopened: no finding of the audit contradicts
one.[^plan][^audit]

| Decision | Choice | Evidence | Since the audit |
|---|---|---|---|
| Browser | Chrome on the desktop, Manifest V3, which Edge, Brave and Arc also run; not Firefox or Safari | The kickoff answers, in the plan | Unchanged: Manifest V3 allows every part below |
| Who it is for | The owner first, then a Chrome Web Store listing | The kickoff answers | Unchanged; the store's policies shape phase 5 (CMP-01 to CMP-03) |
| First shop | Amazon, `www.amazon.com` | The kickoff answers | Unchanged |
| Deadline | None fixed; the first kill date is 2026-12-23 | The kickoff answers | Unchanged |
| Stack | TypeScript under `tsc`, Biome and vitest; no model call, no server | The plan; `scripts/kit.conf` has `EVALS=0` | Unchanged; Playwright, already pinned, and rolldown, already installed, join it below |
| CI | GitHub Actions | The plan; [the CI workflow](../.github/workflows/ci.yml) | Unchanged |
| Repository | A new one, which the owner creates | The brief, in the plan | Unchanged |

### Forced by the audit

#### Hide with the manifest's stylesheet

**Claim:** The sale framing is hidden by `sale-framing.css`, listed in the `css` of the manifest's
content script, which Chrome applies before the page is built; no script hides or removes anything.
**Evidence:** on three live product pages the "was" price existed at 727 to 1,203 ms and a
`document_idle` script ran at 1,952 to 2,544 ms (`node tools/probe-extension.ts timing ...`,
[PERF-01](/audit/performance.md));[^performance] Chrome's documentation: css files are injected
"before any DOM is constructed or displayed for the page" ([ARCH-04](/audit/architecture.md)).
**Alternative considered:** a content script at `document_start` with a `MutationObserver` that
hides each framing element as the parser inserts it, which also acts before most paints and could
judge an element by its text.
**Why rejected:** it puts a script on the parse of every Amazon page, observing documents of 6,900
to 9,000 elements ([PERF-02](/audit/performance.md)), for what a selector already says; and a
script that throws or starts late shows the framing, where a stylesheet has nothing to fail.
**How to reverse:** drop `css` from the content script entry of `src/manifest.json`, and have
`src/content-script.ts` run at `document_start` with the same selectors from
`src/sale-framing-rules.ts`.

#### One module holds every selector

**Claim:** Every selector lives in `src/sale-framing-rules.ts`: the build writes the stylesheet from
it, the content script asks its selectors whether anything matched, and the unit tests check each
one against the saved pages.
**Evidence:** the framing sits under its own classes, `.basisPrice` and `.savingsPercentage`, never
in the element of the price paid, `.priceToPay` ([ARCH-01](/audit/architecture.md)); a broad
selector for the price picked the "was" price on product-2 and product-3
([DQ-03](/audit/data-quality.md)); the block comes more than once a page, some copies hidden
(ARCH-02).[^audit-architecture][^data-quality]
**Alternative considered:** a hand-written `src/sale-framing.css` copied into `dist/`, with the
content script holding its own list of selectors.
**Why rejected:** two lists drift: a selector added to one hides without counting, or counts what is
not hidden, and the tests would hold one list while the other ships.
**How to reverse:** commit the stylesheet the build writes as `src/sale-framing.css`, have the build
copy it, and point the tests at that file.

#### The content script only counts

**Claim:** `src/content-script.ts` runs at `document_idle`, asks only whether any rule matched, and
adds one to `pagesChangedCount` in `chrome.storage.local`; the manifest asks for `storage` alone,
has no service worker and no `host_permissions` key, and its `matches` names
`https://www.amazon.com/*`.
**Evidence:** a content script can use `chrome.storage` directly with the `storage` permission, and
the kickoff's probe wrote and read a count from one ([ARCH-05](/audit/architecture.md)); a
manifest content script needs no host permission beside `matches` (ARCH-06); `localStorage` is
shared with Amazon's scripts ([SEC-04](/audit/security.md)); the pages carry the shopper's name and
delivery location (SEC-01).[^security]
**Alternative considered:** a service worker that keeps the count, told by a message from the
content script: the usual Manifest V3 shape, and a place phase 2's popup could read from.
**Why rejected:** a second entry, a message and a worker Chrome stops when idle, for one read and one
write the content script can make itself; the popup reads `chrome.storage.local` directly.
**How to reverse:** add `background.service_worker` to `src/manifest.json` and a
`src/service-worker.ts` entry to the build, and have the content script send a message instead of
writing.

#### A bundling build, with rolldown

**Claim:** `tools/build-extension.ts`, run by `npm run build`, writes `dist/`: the manifest, the
stylesheet from the rules module, and each script entry bundled into one classic (IIFE) script.
Recommended: rolldown does the bundling, through its own `build()` call, pinned as a direct
devDependency at the 1.2.18 the lock file already holds.
**Evidence:** a manifest content script whose first line imports a helper never ran
(`node tools/probe-extension.ts module-import` printed `"scriptRan":false`,
[ARCH-03](/audit/architecture.md)); rolldown 1.2.18 is installed as Vite 8.3.7's bundler
(`package-lock.json`, lines 1430 and 1570), and Vite stays installed as vitest 5.0.5's peer (line
1680); esbuild appears only as an optional peer of Vite, not installed (line 1606);
`npm ls --omit=dev` lists no package ([SEC-02](/audit/security.md)).[^lock][^package]
**Alternative considered:** esbuild, the usual bundler for extensions, run with `--bundle
--format=iife` for each entry; or Vite's own `vite build` in library mode.
**Why rejected:** esbuild adds a second bundler, with its own platform binary to pin and audit, for
output rolldown already makes from a package the project installs anyway; Vite's library mode
writes several entries only as ES or CommonJS modules, so each classic script would be a run of its
own, with a web page's defaults (an `index.html`, a dev server) an extension has no use for.
**How to reverse:** replace the rolldown `build()` call in `tools/build-extension.ts` with esbuild's
`build({ bundle: true, format: "iife" })`; the entries and the layout of `dist/` stay.

The build is run by `node`, as the audit's tools are (`node tools/probe-extension.ts`).[^probe]
Node strips the types but does not map a `.js` import to a `.ts` file, so an import between the
project's own modules names the `.ts` file, which `tsc` allows with `allowImportingTsExtensions`
beside the `noEmit` the project's `tsconfig.json` already sets. The tracer bullet confirms it.

#### Saved-page tests in happy-dom, and the real extension in Chromium

**Claim:** vitest with happy-dom checks the rules on trimmed saved pages under `tests/pages/`; a
Playwright test loads `dist/` in Chromium, serves each saved page at its Amazon address with
`context.route`, and checks the framing at the first paint and after load, the price paid and the
count; it runs as the `ts-e2e` check, in `make gate` and in CI.
**Evidence:** happy-dom 21.0.4, vitest 5.0.5 and Playwright 1.63.0 are devDependencies of the
project;[^package] `tools/probe-extension.ts` loads an unpacked extension with
`launchPersistentContext`, headless, and serves an Amazon address with `context.route`;[^probe] the
kickoff's probe read `chrome.storage.local` the same way;[^plan] happy-dom's selector parser handles
`:has()` (`node_modules/happy-dom/lib/query-selector/SelectorParser.js`, line 523).
**Alternative considered:** unit tests alone, asking happy-dom whether each framing element's
computed style is `display: none` under the built stylesheet.
**Why rejected:** happy-dom is not Chrome: it does not inject a manifest's css, does not paint, and
cannot show that Chrome applies the stylesheet before the page is built, the claim the design
rests on (PERF-01); the price is a Chromium download in each CI run.
**How to reverse:** remove the `ts-e2e` line from `scripts/checks.conf` and the Chromium step from
`.github/actions/project-setup/action.yml`; the unit tests stand alone.

#### `make gate` proves the tracer bullet

**Claim:** The tracer bullet's one proving command is `make gate`: it runs the kit's `ts-types`,
`ts-lint` and `ts-unit` and the project's new `ts-e2e`, which builds `dist/` first.
**Evidence:** the plan's phase 1: "`make gate` (the end-to-end check among its tests)";[^plan] the
gate runs every line of `scripts/checks.conf` (`make gate`, the pre-push hook, CI),[^checks] and
CI's `checks` job runs the `tests` group after the project's setup action.[^ci]
**Alternative considered:** a separate `make e2e` target, run by hand and in a CI job of its own.
**Why rejected:** a proof outside the gate is the one that gets skipped; the plan, the pre-push hook
and CI all read the gate.
**How to reverse:** move the `ts-e2e` line out of `scripts/checks.conf` into a target of its own.

### Recommended here

#### A rule hides nothing in a block whose price paid it cannot find

**Claim:** Recommended: the stylesheet writes each price-block rule with a guard, as
`#corePriceDisplay_desktop_feature_div:has(.priceToPay) .basisPrice:not(:has(.priceToPay))`, one
rule for each selector, each `display: none !important`, so a block whose price paid is not found
keeps its framing, no hidden element can hold the price paid, and a selector Chrome cannot read
drops only its own rule.
**Evidence:** the plan's first invariant: "A page it does not recognise is left as it was: a sale
left showing is a miss, a price hidden or wrong is a failure";[^plan] the wireframes' error state
of SC-01: "A block whose price paid is not found is left whole, framing included";[^wireframes] the
price paid is read from `.priceToPay` alone (DQ-03); happy-dom parses `:has()`, so the unit tests
run the selectors the stylesheet ships.
**Alternative considered:** the bare classes, `.basisPrice` and `.savingsPercentage`, as ARCH-01
names them.
**Why rejected:** they hide the framing even where Amazon has renamed or moved the price paid, and
would hide the price itself if Amazon ever nested it inside the framing; the guard costs a longer
selector and a `:has()` per rule, whose cost on a 9,000-element page is not measured (PERF-02).
**How to reverse:** write the bare selectors in the stylesheet writer of
`src/sale-framing-rules.ts`; the tests stay as they are.

#### The count is read in the extension's own context

**Claim:** Recommended: the end-to-end test reads `pagesChangedCount` by evaluating
`chrome.storage.local.get` in the content script's isolated world through a DevTools Protocol
session (`context.newCDPSession`), which is the reading the owner makes by hand on 2026-12-23; no
page is added to the package for it.
**Evidence:** phase 1's manifest has no worker and no extension page to evaluate in (the decision
above); the users' moment "The kill date": "DevTools' console on an Amazon tab, set to the
extension's own context, reading `chrome.storage.local`".[^users] Whether the protocol names the
isolated world by the extension's name is for the tracer bullet to prove; if it does not, the
register says so before phase 2.
**Alternative considered:** a small extension page in `dist/` that shows the count, opened by the
test and by the owner at its `chrome-extension://` address.
**Why rejected:** it is a screen the wireframes did not draw and the store's package would carry,
for a reading the popup gives from phase 2.
**How to reverse:** add `src/count.html` and its script as a build entry, and have the test open it.

#### A value read from storage is checked by a small guard, not Zod

**Claim:** Recommended: the count, and from phase 2 the switch's three fields, are checked by a
typed guard function in `src/` when read from `chrome.storage.local`, rather than parsed with a Zod
`strictObject` as the TypeScript conventions ask of data that crosses a boundary.
**Evidence:** the conventions: data that crosses a boundary "is parsed with a Zod
`strictObject`";[^conventions] the audit's response to SEC-02: "Runtime dependencies stay at
none";[^audit] Zod is not among the project's packages.[^package]
**Alternative considered:** Zod, bundled into the content script and the popup.
**Why rejected:** it would be the first runtime dependency, shipped into every Amazon page the
shopper opens, to check one integer, against SEC-02's response.
**How to reverse:** add `zod` to `dependencies` and parse in `src/settings.ts`; EV-07's rule on
`dependencies` changes with it, its reason stated.

#### From phase 2, the switch is an attribute the stylesheet reads

**Claim:** Recommended, for phase 2 to confirm: every rule the build writes gains
`html:not([data-no-sale-off])` in front, and the content script, moved to `document_start`, sets
that attribute only when it reads the switch as off; a switch it cannot read leaves the page
changed.
**Evidence:** the manifest's css is applied before any DOM exists, so before any script of No
Sale's can run (ARCH-04): a condition on it must be one the page carries; the wireframes' error
line on SC-03: "Couldn't read the setting, so pages are still changed. Reopen to retry."; their UX rule:
nothing shown and then taken away.[^wireframes]
**Alternative considered:** registering and unregistering the content script and its stylesheet
from the popup with `chrome.scripting.registerContentScripts`.
**Why rejected:** it adds the `scripting` permission, perhaps host permissions that ARCH-06 keeps
out (guess, for phase 2 to read in Chrome's documentation), and a registration that fails leaves the
popup and the pages disagreeing. The attribute's cost: with the switch off, the framing may appear
a moment after the first paint, which is what the shopper asked for.
**How to reverse:** drop the prefix from the stylesheet writer and register the content script from
`src/popup.ts`.

## Components and capabilities

### Components

| Component | File | What it does | Phase |
|---|---|---|---|
| The manifest | `src/manifest.json`, written to `dist/manifest.json` with the version from `package.json` | Manifest V3; `permissions: ["storage"]`; one content script entry: `matches: ["https://www.amazon.com/*"]`, `css: ["sale-framing.css"]`, `js: ["content-script.js"]`, `run_at: "document_idle"`, `document_start` from 2 (the switch); no `host_permissions`, no `background` | 1; `action` in 2 |
| The rules | `src/sale-framing-rules.ts` | Every selector, each scoped to the blocks of the page kind it is for (`#corePriceDisplay_desktop_feature_div`, `#twister`, every carousel of a product page `[id^='sims-']`, sponsored or not, and a search page's results list `.s-main-slot`); the stylesheet's text; the list the content script asks, each rule marked for whether a match counts the page (`countsThePage`: the carousels' rules do not, NS-01). Selectors avoid `:has(+ a > b)` and chains inside `:has()`, which happy-dom, the unit tests' DOM, reads more loosely than Chromium; a test fails any rule that hides text other than framing | 1; widened in 2, 3, 4, and for sponsored savings (DV-09) |
| The stylesheet | `dist/sale-framing.css` | Written by the build; applied by Chrome before the DOM exists | 1 |
| The content script | `src/content-script.ts`, bundled to `dist/content-script.js` | Asks each rule's selector in turn whether it matches, so a selector Chrome cannot read costs only its own answer; on a match of a rule of the page's own sale, adds one to the count (the carousels' rules are not asked) | 1; the switch in 2, the watcher in 3 |
| The build | `tools/build-extension.ts` | Writes `dist/`; rolldown bundles each entry | 1; the popup's entry in 2 |
| The popup | `src/popup.html`, `src/popup.ts`, `src/settings.ts` | SC-03 | 2 |
| The card rules | `src/sale-framing-rules.ts`, beside the product page's (the plan's `src/listing-cards.ts` was not needed) | The search cards' selectors, in the same list and so the same stylesheet | 4 |
| The store package | `store/`, a packaging step in CI | The listing, the privacy policy, the zip of `dist/` | 5 |

### Capabilities

Each capability cites the use case it serves and the screen that shows it.

| Id | Capability | Serves | Screen | Phase |
|---|---|---|---|---|
| CAP-01 | Hide a product page's sale framing from the first paint, in every copy, the price paid untouched | UC-01 | SC-01 | 1 |
| CAP-02 | Count the pages changed, silently | UC-01, UC-04 | None in phase 1; SC-03 from phase 2 | 1 |
| CAP-03 | Turn No Sale off and on, for every shop or for Amazon alone, from the next page load | UC-04 | SC-03 | 2 |
| CAP-04 | Show the switch, how long No Sale has been off, and the count | UC-04 | SC-03 | 2 |
| CAP-05 | Hide deal badges, countdowns, "% claimed" bars and coupon savings on a product page, and keep them hidden after a size or colour is picked | UC-02 | SC-01 | 3 |
| CAP-06 | Hide the framing on search cards and carousels, the cards loaded on scroll included | UC-03 | SC-02 | 4 |
| CAP-07 | Publish the tested package with a listing and a privacy policy that hold against the code | UC-05 | None: the store lays the listing out | 5 |

Every screen of the wireframes resolves to a capability: SC-01 to CAP-01 and CAP-05, SC-02 to
CAP-06, SC-03 to CAP-03 and CAP-04.[^wireframes]

### Data

| Id | Data | Where it lives | Read by | Written by |
|---|---|---|---|---|
| DATA-01 | A product page's HTML as Amazon sends it: the price block, `#corePriceDisplay_desktop_feature_div` (`.priceToPay`, `.basisPrice`, `.savingsPercentage`), the size and colour choices under `#twister`, the carousels; and in its header the shopper's name and delivery location (SEC-01) | The shopper's tab | Chrome's style engine; the content script's yes-or-no question | Amazon; never No Sale |
| DATA-02 | The rules, and the stylesheet written from them | `src/sale-framing-rules.ts`; `dist/sale-framing.css` in the package | The build, Chrome, the content script, the tests | The builder; a change is a new version (SEC-03) |
| DATA-03 | The counts: `pagesChangedCount`, and from phase 4 the searches and the product pages opened from them; numbers only | `chrome.storage.local` | The popup from phase 2; the owner through DevTools; the end-to-end test | The content script |
| DATA-04 | The switch: on or off, every shop or Amazon alone, and since when | `chrome.storage.local` | The content script, the popup | The popup, from phase 2 |
| DATA-05 | Saved pages, signed out, trimmed to the blocks a test needs, with `tests/pages/index.json` naming each page's address and what it holds | `tests/pages/`, in the repository, never in the package | The unit and end-to-end tests | The saver and the trim, run by hand |
| DATA-06 | A search page's HTML: the cards, `div[data-component-type="s-search-result"]`, with their struck-through prices and badges (ARCH-07) | The shopper's tab | Chrome's style engine | Amazon, from phase 4 |
| DATA-07 | The listing, the privacy policy and the screenshots | `store/` | The store's review; P-02 | The owner and the builder, in phase 5 |

## Trust boundaries

No Sale has no server, so every boundary is inside the shopper's Chrome or between the builder's
repository and the outside. Chrome enforces most of them; the rest are held by a test.

| Boundary | What crosses it | Who enforces it |
|---|---|---|
| Amazon's servers and the shopper's Chrome | Amazon's HTML, styles and scripts: untrusted, with the shopper's name and delivery location in them (SEC-01) | Chrome's renderer. No Sale reads the page only through selectors: it never reads text, evaluates or stores anything of the page |
| Amazon's scripts (the page's main world) and No Sale's content script (its isolated world) | The shared DOM only. Amazon's scripts can tell No Sale is there, from a hidden element's style and, from phase 2, the off attribute; nothing of the shopper's crosses | Chrome's isolated worlds; No Sale keeps its count in `chrome.storage.local`, never in the page's `localStorage` (SEC-04), held by EV-07 |
| No Sale's package and the network | Nothing: no remote code (SEC-03), no network call, no runtime dependency (SEC-02) | Chrome's Manifest V3 rule on remote code; the manifest's `storage` alone; EV-07; CI's `npm audit`[^ci] |
| Amazon's pages and the shopper's other sites | Nothing: No Sale runs only where `matches` says, `https://www.amazon.com/*` (ARCH-06) | Chrome, from the manifest; EV-07 holds the manifest |
| The Chrome profile and the person at the keyboard (P-03) | The count, and from phase 2 the switch, readable by anyone at the profile | Nothing technical: No Sale stores no page, product, price or time of a visit, so there is nothing personal to read |
| The builder's repository and the shopper's pages | Saved pages under `tests/pages/`, trimmed | The saver runs signed out, by hand, at most three products a search (CMP-04); the trim drops the header; EV-06 fails on a name greeting or a delivery line |
| The tests and Amazon | Nothing: `make gate` and CI never reach Amazon | The end-to-end test's `context.route` serves each saved page and aborts every other request |
| The builder and the store's shoppers (P-02), from phase 5 | The package, built from the commit the gate tested; nothing comes back | The Chrome Web Store's review; phase 5's packaging step; EV-11 |

## Data flow: one request, end to end

The request is UC-01's moment, A sale on the product page.[^users] It starts on SC-02, a search
page, where the shopper opens a card, and ends on SC-01, the product page, which shows the answer:
the price paid with nothing beside it.

1. **SC-02, or a link.** The shopper opens a card ("opens a card", in the wireframes' flow) or a
   link from elsewhere. Chrome asks Amazon for `https://www.amazon.com/dp/<id>`, which `matches`
   names, so No Sale's content script entry applies to the tab.
2. **Chrome, before any DOM.** Chrome injects `sale-framing.css` from the package before the parser
   builds anything (ARCH-04). Nothing of No Sale's has run.
3. **Amazon's servers, then the parser.** The HTML streams in with the framing already in it
   (PERF-01). As the parser inserts each `.basisPrice`, `.savingsPercentage` and struck-through
   price under the product page's blocks, a rule matches it: `display: none` from the moment it
   exists, its screen reader's copy with it (DQ-02).[^data-quality] `.priceToPay` matches nothing.
4. **The first paint, and every paint after it.** SC-01 shows the price paid alone in every copy
   of the block ([5], [8], the "Used" row [11]), the size and colour choices without their
   struck-through prices ([7]) and the carousels' cards without theirs ([12]). Amazon's scripts
   run as they always do; an element they add later is matched the same way.
5. **`document_idle`, in the isolated world.** `content-script.js` asks each rule's selector
   whether it matches anything: a yes or a no. It reads no text, no price and nothing else of the
   page.
6. **`chrome.storage.local`.** On a yes, it gets `pagesChangedCount` and sets it one higher. On a
   no, a page with no sale or a page phase 1 does not cover, it does nothing.
7. **The answer.** SC-01 as Amazon draws it, without its framing. The count stays silent until
   phase 2's popup, SC-03, shows it.

```mermaid
flowchart LR
    subgraph AMAZON ["Amazon's servers: untrusted, outside No Sale"]
        HTML["Product page HTML: the price block, the size and colour choices, the carousels"]
    end
    subgraph CHROME ["The shopper's Chrome: Chrome enforces every boundary inside"]
        subgraph MAIN ["The page: Amazon's DOM and scripts, the main world"]
            SC_02["SC-02: the shopper opens a card, or a link"]
            DOM["The DOM, built as the HTML arrives"]
            SC_01["SC-01: the price paid alone, from the first paint (UC-01)"]
        end
        subgraph PACKAGE ["No Sale's package, dist/: no network, no remote code (SEC-03)"]
            CSS["sale-framing.css, written from src/sale-framing-rules.ts (ARCH-04)"]
            SCRIPT["content-script.js at document_idle, the isolated world (ARCH-05)"]
        end
        subgraph STORAGE ["chrome.storage.local: No Sale's own, not the page's (SEC-04)"]
            COUNT["pagesChangedCount"]
        end
    end
    SC_02 -->|"1. asks for www.amazon.com/dp/..."| HTML
    CSS -->|"2. injected before any DOM is built"| DOM
    HTML -->|"3. streamed in and parsed"| DOM
    DOM -->|"4. framing display none, the price paid untouched"| SC_01
    DOM -->|"5. did any rule match? yes or no"| SCRIPT
    SCRIPT -->|"6. get, then set one higher"| COUNT
```

## Verification design

### How the first paint is checked

On live pages the "was" price arrived after Amazon's first paint: first paint at 336 to 756 ms,
the "was" price at 727 to 1,203 ms.[^performance] So "the first paint" means the first frame each
framing element could be in, not the page's first frame. The end-to-end test adds a script to
every page before its HTML is parsed (`context.addInitScript`, in the page's main world). It
records, for each framing element as the parser inserts it, `element.checkVisibility()`, inside a
`MutationObserver` callback, which runs before the frame that would draw the element; and again
at the first `requestAnimationFrame`. After `load`, Playwright checks every framing element again
with `isVisible()`, and compares the text of `.priceToPay`'s `.a-offscreen` copy with the saved
page's. Each test opens a fresh profile, so the count starts at none.

The route serves each saved page at the address in `tests/pages/index.json` and aborts every other
request, so the test never reaches Amazon or any other host and runs the same on a machine and in
CI. A trimmed page keeps Amazon's inline `<style>` elements and drops every `<script>`.

### Eval categories

The plan's eval case is a saved-page case, run by vitest and by Playwright, since the project has
no eval harness.[^plan] Each category below is a group of such cases.

| Id | Category | Run by | Phase | Fails when |
|---|---|---|---|---|
| EV-01 | The price paid untouched | vitest; Playwright | 1 | A rule matches `.priceToPay`, an element that holds it, or one inside it; in Chromium, `.priceToPay` is not visible, or its text differs from the saved page's |
| EV-02 | The framing hidden in every copy | vitest; Playwright | 1 | A `.basisPrice`, the "ⓘ" beside it (`.basisPriceLegalMessage`), its screen reader's copy (`.apex-basisprice-offscreen-label`), a `.savingsPercentage` or a struck-through price under the product page's blocks, a card's screen-reader copy of its "List:" price, or the space left after a carousel's "-30%", or a carousel card's struck-through price, its label, its share saved or its deal badge, sponsored or not (DV-09), is matched by no rule, or is visible after load, the hidden "Used" row and the size and colour choices included; the stylesheet the build writes lacks a rule for a selector of the module; for the wireframes' accessibility floor (DV-10), a link the rules emptied is left for Tab, in happy-dom or in Chromium, or a rule hides text that is not framing. Recommended: the price block's accessible text (Playwright's `ariaSnapshot`) still says "List Price" or "Typical price" |
| EV-03 | Fail open | vitest; Playwright | 1 | Any rule matches in the product's own part (`#ppd`) of the page with no sale, or anywhere outside its carousels, whose savings of other products are hidden as on every page (DV-09), or inside a price block whose `.priceToPay` the test removed in memory; in Chromium, the product's part of the page with no sale shows less than Amazon sent |
| EV-04 | Not at the first paint | Playwright | 1 | A framing element is visible when the parser inserts it, or at the first frame |
| EV-05 | The count | Playwright | 1 | The count is not one after the sale page on a fresh profile, or moves on the page with no sale, whatever its carousels show (NS-01) |
| EV-06 | Nothing personal in a saved page | vitest | 1 | A page under `tests/pages/` holds Amazon's greeting with anything but "Hello, sign in", or a delivery line |
| EV-07 | Nothing leaves the browser | vitest | 1 | `src/` names `localStorage`, `fetch`, `XMLHttpRequest`, `WebSocket` or `sendBeacon`; the manifest asks for more than `storage`, has a `host_permissions` key, or `matches` other than `https://www.amazon.com/*`; `package.json` has a `dependencies` entry |
| EV-08 | The switch | Playwright; vitest | 2 | With the switch off, a saved sale page does not come out as it went in; turned back on, the next page is not changed; the count the popup shows is not the count stored |
| EV-09 | Badges, timers and redraws | vitest; Playwright | 3 | A deal badge, countdown or "% claimed" bar the plan hides is left; a badge that is not a sale ("Overall Pick"), or a coupon or anything inside one, is hidden (DV-06); after a size or colour is picked, framing is back |
| EV-10 | Search cards | vitest; Playwright | 4 | A card loses its price paid, or keeps its struck-through price, its label, its percentage or its deal badge; a card with no sale changes; a card loaded on scroll keeps its framing; a sponsored card, or a card of a sponsored carousel among the results, keeps its framing (DV-09) |
| EV-11 | The package and its policy | vitest; CI | 5 | The package the store receives is not the one the gate tested; the privacy policy claims what the code does not do |

The unit cases live in `tests/sale-framing-rules.test.ts` (EV-01, EV-02, EV-03),
`tests/saved-pages.test.ts` (EV-06) and `tests/extension-package.test.ts` (EV-07); the end-to-end
cases in `tests/extension.e2e.ts` (EV-01 to EV-05). Each saved-page test file opens with
`// @vitest-environment happy-dom`.

### By hand

- The owner loads `dist/` unpacked in Chrome and opens an Amazon sale page: one price, no "List
  Price", "Typical price" or percentage, the plan's live check.[^plan]
- Recommended, once after the tracer bullet and never in CI: the audit's timing probe run again
  on the same three live pages with `dist/` loaded, to compare Amazon's first paint with and
  without No Sale (a `dist` option added to `tools/probe-extension.ts`).

### Known blind spots

- **Amazon changes its markup.** A renamed class passes every saved page and shows the framing
  live: a miss. The owner sees it, the count stops rising while they shop, and the saver runs again
  at each phase (DQ-05).
- **A restructure the guard cannot see.** If Amazon moved the price paid inside the framing under
  a new class, a rule could hide the price: the one failure no test here catches before it happens
  live. The owner's live check and the plan's kill criterion, one such page, are the net.
- **Amazon's own stylesheets and scripts** are not loaded in the tests. An Amazon rule that beats
  `display: none !important` would show only live; a redraw by Amazon's scripts (a size picked,
  the "Used" row opened) is not run on a trimmed page, so phase 3's end-to-end case proves on a
  real redraw that the stylesheet keeps applying.
- **happy-dom is not Chromium.** A selector the two match differently fails one of the two layers,
  since the end-to-end test runs every saved page in Chromium too.
- **The first-paint check reads computed visibility,** not pixels on a screen.
- **Pages no one saved:** a signed-in page (a Prime price), the cart and checkout, a layout the
  sample lacks ("Save $X (23%)"). `matches` reaches them; only the scoping of every rule to the
  product page's blocks keeps them unchanged.
- **The count is approximate:** two tabs loading at once can lose one; a reload counts again; a
  page whose only match is the hidden "Used" row counts.
- **A screen reader:** `display: none` takes the element out of the accessibility tree, and the
  recommended `ariaSnapshot` check reads Chromium's tree, not a screen reader.

## Failure behavior per dependency

What the shopper sees when each dependency is down, slow or wrong. In every row, a failure of No
Sale's shows Amazon's own page, never a price hidden.

| Dependency | Down | Slow | Wrong |
|---|---|---|---|
| Amazon's markup, the classes the rules name | Renamed: nothing matches, SC-01 shows its framing as Amazon sent it, a miss; the count stops rising | Not slow on its own: it arrives with the page | Restructured: a block without `.priceToPay` keeps its framing (the guard); a price paid moved inside the framing under a new class would be hidden, the failure the plan kills phase 1 on |
| Amazon's servers | Amazon's own error page, untouched | Amazon draws as it always does; the stylesheet is in place before the page and waits on nothing; No Sale adds no wait | A robot check or another page: nothing matches, untouched |
| Chrome's injection of the stylesheet | The extension off, removed, or not allowed in a private window: Amazon's page as sent | Cannot be slow: it is applied before the DOM | A selector Chrome cannot read: its rule is dropped and its framing shows, a miss; the other rules hold, one selector each |
| The content script | Throws or does not run: the page is changed all the same, and the count misses it | Runs after the page is shown; nothing waits on it | Counts a page it should not: the count reads high; no price is touched |
| `chrome.storage.local` | A write fails: the count misses one page. From phase 2, a switch that cannot be read leaves pages changed, and the popup says so in SC-03's error lines | The get and the set run after the page is shown | Two tabs at once: one increment lost, the count reads low |
| The build and test tools: rolldown, vitest, happy-dom, Playwright's Chromium, npm | The gate is red, or says the machine is not set up (exit 3) when Chromium is missing; nothing ships | A slower gate | A tool that builds a wrong `dist/`: the end-to-end test runs the built package, so it fails |
| GitHub Actions | No CI run; `make gate` on the machine is the same proof | A slower run | A runner without Chromium's system libraries: the setup step installs them, or the check fails |
| The Chrome Web Store, from phase 5 | A fix waits to reach P-02 | The review's time | A refusal: the listing stays down, phase 5's kill criterion |

## Speed against completeness

The budget is the users' tolerance: none of the framing on screen at any moment, the first paint
included, and "No page may be slower to show than without the extension".[^users]

| What | Budget | How it is met | What is dropped to meet it |
|---|---|---|---|
| Framing on screen | None, at any moment | The manifest's stylesheet, before the DOM (DV-01) | Anything a selector cannot name: in phase 3, a badge told only by its text waits for a script, or is held hidden, the owner's call |
| Time added before Amazon's page shows | None the shopper can see; not yet measured | No script before the page is shown; a short list of rules, each scoped to an id of the product page; no watcher in phase 1 | A whole-document watcher (PERF-02); any judgment made by a script while the page is parsed |
| The content script | After the page is shown | `document_idle`; one question per rule; one get and one set | Exact counting across tabs; any record of which page it was |
| The popup, phase 2 | Drawn in its first frame | Two values read from `chrome.storage.local` as it opens | Nothing |
| A redraw, phase 3 | No framing back after a size or colour is picked | The stylesheet applies to the elements Amazon adds; a watcher on the price block alone, only for text | A watcher over the document |
| Cards loaded on scroll, phase 4 | None drawn with framing | The stylesheet applies to each card as Amazon adds it | A script that walks every card |

## Deviation register

| Id | The brief said | Reality (evidence) | Substitute |
|---|---|---|---|
| DV-01 | The plan's phase 1 files: `src/sale-framing.ts` "finds and removes the sale framing in a product page's price block", and `src/content-script.ts` "runs it once the page is ready" | On three live product pages the "was" price existed at 727 to 1,203 ms and a `document_idle` script ran at 1,952 to 2,544 ms ([PERF-01](/audit/performance.md)); Chrome applies a manifest's css "before any DOM is constructed or displayed for the page" ([ARCH-04](/audit/architecture.md)) | `src/sale-framing-rules.ts` holds the selectors; the build writes `dist/sale-framing.css` from it, listed in the manifest's `css`; `src/content-script.ts` only counts. No Sale removes or edits nothing of Amazon's |
| DV-02 | The plan's phase 1 end-to-end test "checks the same on the real page", the page as the script left it | A check made after load would pass framing shown for 1.2 to 1.3 seconds before a script acts (PERF-01); the audit: "The end-to-end test must check the first paint, not only the page once the script has run" | `tests/extension.e2e.ts` checks each framing element as the parser inserts it and at the first frame, then after load (EV-04) |
| DV-03 | The plan's phase 1 hides the price block's "was" price and savings; phase 4 hides "The struck-through prices ... on the cards of search results, carousels and 'Customers also bought'" | Every product page carries one to four struck-through prices under `#apex_price` in the size and colour choices ([ARCH-02](/audit/architecture.md)), and the product page's carousels carry their own, six in one carousel (ARCH-07); the audit's response: "Phase 1 hides every struck-through price on a product page; the labels left on cards are phase 4's" | Phase 1 hides every struck-through price under the product page's blocks: the price block's copies, the size and colour choices, the carousels. A carousel card's "List:" label and deal badge stay until phase 4 hides the row that holds both (the wireframes' open item 6) |
| DV-04 | The plan's phase 4 files: "`manifest.json` (Amazon's search pages)" | A content script declared in the manifest needs no host permission beside `matches` (ARCH-06), and the audit's response names Amazon's pages once: "`matches` names Amazon's pages once" | From phase 1, `matches` names `https://www.amazon.com/*`, so phase 4 changes no permission and an update never asks the shopper again; every rule is scoped to the blocks of the page kind it is for, so a page no phase covers yet is matched by nothing |
| DV-05 | The plan's phase 3 files: "`src/content-script.ts` (watches the price block for changes)" | The end-to-end case `a redraw after load` replaces the price blocks, the deal badge and the size choices after load, as Amazon does when a size or colour is picked, and no framing is visible when they are inserted again: the stylesheet applies to elements added later. No rule of phase 3 needs a page's text | No watcher: the stylesheet alone keeps a redrawn block clean, and the content script stays as phase 2 left it |
| DV-06 | The plan's phase 3: hide "coupon savings ("Save 20% with coupon")" | A coupon changes the price the shopper pays once applied, and the plan's first invariant is that the price paid "is always shown, exactly as the shop shows it"; the users' and the wireframes' open items recommend keeping it | Coupons stay as Amazon shows them: the owner's call on 2026-12-13, "keep coupons visible". `tests/sale-framing-rules.test.ts` holds that no rule hides a coupon or anything inside one, on a product page and on a search page |
| DV-07 | The plan's phase 3: "countdowns and "% claimed" bars" | On 2026-12-09, Amazon's deals page and six of its deals showed only a "Limited time deal" badge, with no visible countdown and no "% claimed" bar; the countdown's labels sit inside the badge, which the deal-badge rule hides whole | The deal-badge rule covers the countdown inside the badge; a "% claimed" bar gets its rule when a saved page shows one |
| DV-08 | The architecture's guard: each price-block rule applies only to a block that holds `.priceToPay` | In all six product pages the audit saved, `.savingsPercentage` comes about 220 bytes before `.priceToPay` in the HTML, so the guarded rule matches only once both are parsed; the end-to-end first-paint check finds nothing visible at insertion, but a page served whole cannot show a network chunk that ends between the two | Kept: the guard protects the price paid, the stronger invariant; the gap is a known blind spot, seen only if a chunk boundary falls in those bytes |
| DV-09 | The plan's phase 4 test: "a sponsored card and a card with no sale are left as they were" | Neither search the saver kept on 2026-12-09 held a sponsored card. On 2026-12-13 it kept a product page with two sponsored carousels (`#sims-sponsoredProducts_feature_div_0`, `#sims-sponsoredProducts2_feature_div_0`) and a search page with a sponsored "featured" carousel inside the results list, outside every `s-search-result` card. The same pages showed that the similar-items carousels write their struck-through price as a plain `.a-text-strike` span and their share saved in a class with a hash in it (`_cDEzb_apex-savings-percent_nsC2Z`), which the phase 1 carousel rule did not match; and a carousel's deal badge is not Amazon's `.a-badge` but an id ending `_dealsXbadge-badge` (sponsored) or a hashed `savingsRioCompliantBadgeWrapper` class (similar items), seen live on 2026-12-13 and already in four saved pages | Sponsored savings are hidden like any other: the owner's call on 2026-12-13, "hide sponsored savings too". Every carousel of a product page (`[id^='sims-']`), sponsored or not, loses its struck-through prices, its "List:" rows, its shares saved and its deal badges; the search rules cover the whole results list (`.s-main-slot`), its sponsored carousels included; the "Sponsored" label stays, and a card with no sale is left as it was (EV-10). A call made for the owner, beyond their words and open for their word: the carousels' rules hide but do not count a page, so a product with no sale of its own is not counted for the savings of the products beside it (NS-01) |
| DV-10 | The wireframes' accessibility floor: "A screen reader must not say the 'was' price either", the whole element hidden "its screen reader's copy with it" | The zero-context review of 2026-12-13 ([the review](/design-review/2026-12-13-zero-context.md)) heard the savings with No Sale on: Amazon writes a screen reader's copy beside each visible "was" price, not inside it (`.apex-basisprice-offscreen-label`, a card's `.a-offscreen` "List: $88.95"), and gives the price paid only inside one sentence, "$19.97 with 90 percent savings" (`#apex-pricetopay-accessibility-label` in the price block, the class `.apex-pricetopay-accessibility-label` in the size and colour choices), the price's own off-screen text being blank. Hiding a "-30%" or a "List:" row also left the link around it empty, a tab stop with no name | The copies beside a "was" price are hidden with it, and so are the links the rules empty; tests read both in happy-dom and in Chromium. The sentence that holds the price paid stays as Amazon sends it: CSS cannot shorten it, and hiding it would silence the price paid. Rewriting it from Amazon's own template is the owner's call, since it would change DV-01 |
| DV-11 | DV-04: "`matches` names `https://www.amazon.com/*`"; DV-05: "No watcher"; the plan's "Amazon first" | The owner asked on 2026-12-18 for "more sites ... other marketplaces besides just Amazon". Read live that day: Best Buy, eBay and Etsy mark their framing in their markup (`price-block-savings`, `.strikethrough`, `search-collage-promotion-price`); Walmart's "Deal" badge and its "Best seller" badge are the same `badgeTagComponent` told apart only by their words, and Target writes "reg $69.99" as plain pieces of one price line (`text-quill-insert-1`, `-2`); Chromium drops a rule whose `:has()` holds another, which happy-dom reads | No Sale runs on www.amazon.com, www.walmart.com, www.target.com, www.bestbuy.com, www.ebay.com and www.etsy.com (`src/shops.ts`), one content script entry and one stylesheet a shop, still with no host permission. What a selector can name is hidden by the stylesheet before the first paint, as on Amazon (`src/other-shops-rules.ts`); what only words tell apart is marked by the content script once the page is parsed and, through a `MutationObserver` a frame at a time, as cards arrive, and the stylesheet hides what is marked: so on those five shops a badge told by its words can show for the moment before the page is parsed. Every rule guards the shop's price paid, and the marking asks the same guard. Amazon is unchanged: no text rule, no watcher. Searches are counted on Amazon alone (DR-03 is Amazon's signal); pages changed on every shop. eBay's carousels on a listing are covered since DV-13 |
| DV-12 | The wireframes: "No Sale draws nothing on Amazon's pages"; the suite's idea 11, "The only request it makes is to Amazon's own offers page" | The owner folded "Other Offers" into No Sale on 2026-12-19. Every saved product page carries Amazon's "Other sellers on Amazon" box (`#aod-ingress-link`), which already names the lowest other offer ("New (2) from $199.99 & FREE Shipping."), so no request is needed; two of the four boxes say "New & Used", whose lowest offer may be a used item | One line after the first price block (`src/other-offers.ts`), only when a "New" offer is cheaper by at least 50 cents and 1%, a named shipping charge added; it starts "No Sale:" so it is never read as Amazon's, links to Amazon's own offers panel, is read again as the page changes and goes when switched off. No fetch: EV-07 still holds. The default offer's own delivery charge is not read, so the line says "with free shipping" only of the other offer |
| DV-13 | DV-05: "No watcher"; DV-10: "Rewriting it from Amazon's own template is the owner's call"; the switch's scope, "every shop" or "Amazon alone" | The owner's goal of 2026-12-22 asks for a per-site off switch, full screen reader support and no visible slowdown. Read live that day, Walmart says "Price Now $79.98 Was $129.00" to a screen reader on every card; Target, Best Buy and eBay had framing no rule named; a mark stayed on an element after the shop wrote other words into it; and on a saved product page 60 frames of small changes cost 147 ms of script, since each read the page around it again | `src/page-marker.ts` follows every shop's page from its start, reads only the line or card a change touches (12 ms for the same 60 frames), and a part that arrives piece by piece, as a loading page does, once (what is left while a page loads is mostly the price of watching it: an observer that does nothing costs 8 to 20 ms of the 27 to 39 ms added on two saved product pages and a search), takes a mark off when the words change, and stops while switched off. `src/spoken-prices.ts` takes the sale's words out of Walmart's and Amazon's spoken price (on Amazon at once, on Walmart a second after the page loads), and gives them back when switched off. `src/shops-off.ts` keeps a list of shops turned off, in place of the scope; the popup asks the page in front which shop it is, so no permission is added |
| DV-14 | DV-01: the stylesheet hides what is sale framing, and changes nothing else | Read live on 2026-12-22, Target prints a reduced price in red and Walmart in green, on cards and product pages, and every other price in ink: with the words gone, the colour still said "sale" | `src/sale-colour-rules.ts` prints a reduced price in the shop's own ink on Target, Walmart and Etsy, in the same stylesheet and under the same switch. It sets the text's fill, since Target's `color` is `!important` inside a cascade layer. These rules hide nothing and do not count a page. A rule comes out by deleting its entry |

Anything the tracer bullet shows to be wrong here gets its row before phase 2 starts.

## Traceability matrix

| Use case | Screen | Capability | Data | Audit finding | Eval category | Metric |
|---|---|---|---|---|---|---|
| UC-01 | SC-01 | CAP-01 | DATA-01, DATA-02, DATA-05 | ARCH-01, ARCH-02, ARCH-04, ARCH-07, PERF-01, DQ-01, DQ-02, DQ-03, DQ-05, SEC-01, SEC-03 | EV-01, EV-02, EV-03, EV-04, EV-06 | The phase 1 signal: pages changed, and one thing on sale left unbought |
| UC-01 | SC-01 | CAP-02 | DATA-01, DATA-03 | ARCH-05, ARCH-06, SEC-02, SEC-04 | EV-05, EV-07 | The phase 1 signal: pages changed |
| UC-04 | SC-03 | CAP-03 | DATA-02, DATA-04 | ARCH-04, ARCH-05, SEC-04 | EV-08 | The phase 2 signal: off now and then, back on within a day |
| UC-04 | SC-03 | CAP-04 | DATA-03, DATA-04 | SEC-01, SEC-04, CMP-02 | EV-08 | The phase 2 signal |
| UC-02 | SC-01 | CAP-05 | DATA-01, DATA-02, DATA-05 | DQ-04, DQ-05, PERF-02 | EV-09 | The phase 3 signal: no page sent back with a badge or a timer showing |
| UC-03 | SC-02 | CAP-06 | DATA-02, DATA-05, DATA-06 | ARCH-06, ARCH-07, DQ-04 | EV-10 | The phase 4 signal: fewer product pages opened per search |
| UC-05 | None: the store lays the listing out | CAP-07 | DATA-02, DATA-07 | ARCH-06, SEC-02, SEC-03, CMP-01, CMP-02, CMP-03 | EV-07, EV-11 | The phase 5 signal: the store's weekly users |

The metric column names the plan's signals; it takes ids once `docs/KEY_METRICS.md` exists, and
`make trace` then prints the chain from the north star down.[^plan]

## Tracer bullet

### The feature

On an Amazon product page with a sale, the "was" price, the share saved and every struck-through
price under the product page's blocks are not on screen at any moment; the price paid is shown
exactly as Amazon shows it; and the count of pages changed goes up by one. It is the plan's phase
1, UC-01, testing B-01, and the plan's "never cut".[^plan]

### The layers it crosses

| Layer | In the tracer bullet | Where |
|---|---|---|
| Input | Amazon's product page as sent; in the tests, saved pages | DATA-01, `tests/pages/` |
| Logic | The rules, with the fail-open guard | `src/sale-framing-rules.ts` |
| Output | The stylesheet Chrome applies before the DOM | `dist/sale-framing.css`, listed in the manifest |
| Storage | The count | `src/content-script.ts`, `chrome.storage.local` |
| Model call | None: the project calls no model | |
| Build | The manifest, the stylesheet, the bundled content script | `tools/build-extension.ts`, `dist/` |
| Test and eval case | The saved-page cases, unit and end to end | EV-01 to EV-07 |
| Gate | The new `ts-e2e` check beside the kit's three | `scripts/checks.conf` |
| CI | Node, the packages and Chromium before the `checks` job | `.github/actions/project-setup/action.yml` |
| Deploy path | `dist/` loaded unpacked in the owner's Chrome; the store waits for phase 5 | `chrome://extensions` |

### The files of phase 1

- `src/manifest.json`, as the components table says.
- `src/sale-framing-rules.ts`: the rules, the stylesheet's text, the list the content script asks.
- `src/content-script.ts`: the yes-or-no question and the count, with the guard on the stored
  value.
- `tools/build-extension.ts`: writes `dist/manifest.json`, `dist/sale-framing.css` and
  `dist/content-script.js`.
- `tools/require-chromium.ts`: exits 3, the gate's "machine not set up", with the install command,
  when Playwright's Chromium is missing.
- `tools/save-amazon-pages.ts`, given an address by hand for the page with no sale; recommended,
  `tools/trim-saved-page.ts`, which keeps the head's inline styles and the product page's blocks
  and drops every script and the header.
- `tests/pages/` and its `index.json`: a page with an implausible "Typical price" (DQ-01), a page
  with two price blocks and a hidden "Used" row (ARCH-02), and a page with no sale, saved before
  the code (DQ-05). The audit's eight pages were not committed and Amazon's deals change daily, so
  they are saved again: a page saved again is a new case.[^audit]
- `tests/sale-framing-rules.test.ts`, `tests/saved-pages.test.ts`,
  `tests/extension-package.test.ts`, `tests/extension.e2e.ts`, and `tests/vitest.e2e.config.ts`,
  inside `tests/` so that `tsc` and Biome check it with the tests. vitest's default pattern
  (`*.test.ts`) leaves the end-to-end file out of `ts-unit`.
- `package.json`: `build` runs `node tools/build-extension.ts`; `e2e` runs the build, then
  `vitest run --config tests/vitest.e2e.config.ts`; `dev`, Vite's server for a web page, goes;
  `rolldown` is pinned at 1.2.18.
- `tsconfig.json`: `allowImportingTsExtensions`.
- `scripts/checks.conf`: `tests ts-e2e: node tools/require-chromium.ts && npm --prefix . run
  --silent e2e`, with a comment saying how to install Chromium (`npx playwright install
  chromium`).
- `.github/actions/project-setup/action.yml`, which installs nothing today,[^project-setup] with
  the steps the `ts-e2e` check needs in CI:

  ```yaml
  - uses: actions/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1  # v7.1.0
    with:
      node-version-file: ./.nvmrc
      cache: npm
      cache-dependency-path: ./package-lock.json
  - shell: bash
    run: npm ci --no-audit --no-fund
  - shell: bash
    run: npx playwright install --with-deps chromium
  ```

  The commit is the one the `typescript` job already pins.[^ci]
- `.gitignore`: `dist/`.
- Gone: `src/index.ts` and `tests/index.test.ts`, the starter's greeting.

The order inside the phase is the plan's, the test first: the pages saved and trimmed, the page
with no sale first; EV-06; EV-01 to EV-03 and EV-07, seen to fail; the rules and the manifest; the
build; EV-04 and EV-05, seen to fail; the content script; the CI setup; the gate green; then the
owner's Chrome.

### The proving command

```bash
make gate
```

It is green when `ts-types`, `ts-lint`, `ts-unit` and `ts-e2e` pass, the end-to-end check having
built `dist/` and run it in Chromium. Then, by hand, the owner's live check above.

### The slices that follow

One vertical slice at a time, in the plan's order; a layer is widened only when its slice needs it.

| Phase | Slice | Layers it widens | Files | Proof |
|---|---|---|---|---|
| 2 | The switch: UC-04, SC-03 | A screen of No Sale's own, the popup; the manifest gains `action`; the content script moves to `document_start` and reads the switch; every rule gains the off attribute; storage gains the switch (DATA-04); the build gains the popup's entry | `src/popup.html`, `src/popup.ts`, `src/settings.ts`, `src/manifest.json`, `src/content-script.ts`, `src/sale-framing-rules.ts`, `tools/build-extension.ts` | EV-08, in `make gate` |
| 3 | The rest of the framing: UC-02, SC-01 | The rules gain deal badges by their owner attribute (`data-csa-c-owner="DealsX"`, DQ-04), countdowns, "% claimed" bars and coupon savings, as the plan stands; the content script gains a narrow watcher on the price block alone, for what a selector cannot tell (PERF-02). Its first case asks whether the stylesheet alone keeps a redrawn block clean; if it does, the watcher is only for text, and the register says so | `src/sale-framing-rules.ts`, `src/content-script.ts`, `tests/pages/` with a lightning deal and a coupon page | EV-09 |
| 4 | Search cards: UC-03, SC-02 | The cards' rules: the row that holds a struck-through price and its label, the percentage, the deal badges; the stylesheet reaches the cards added on scroll by itself; storage gains the counts phase 4's signal needs; no manifest change (DV-04) | `src/listing-cards.ts`, `src/content-script.ts`, `tests/pages/` with a search page | EV-10 |
| 5 | The store: UC-05 | A packaging step: CI zips `dist/` from the commit the gate tested; the listing and the privacy policy, held against the code (EV-07 holds it from phase 1) | `store/listing.md`, `store/privacy-policy.md`, `store/screenshots/`, the packaging step; each Markdown file there listed in `docs/references/outside-the-bundle.md`, as the gate requires | EV-11 |

## Cut order

Within phase 1, if time runs short, cut from the top:

1. The trimming tool: the pages are trimmed by hand, EV-06 still holding each.
2. The accessible-text check of EV-02: the unit test still holds that the whole element is matched,
   and `display: none` takes its screen reader's copy with it (DQ-02).
3. The carousels' struck-through prices (DV-03): back to phase 4; the carousels show their saving
   on a product page until then, a miss.
4. The end-to-end check of the count (EV-05): the owner reads the count by hand on the first day
   instead.

Across phases, the plan's order stands: phase 5, then 4, then 2, then 3.[^plan]

Never cut: the stylesheet before the first paint (CAP-01); the price paid untouched and the
fail-open guard (EV-01, EV-03); the first-paint check (EV-04); the fixture check (EV-06); nothing
leaves the browser (EV-07); and the end-to-end test in CI. Without them the tracer bullet proves
none of the plan's invariants.

## Not built

- **A service worker.** Phase 1 counts from the content script (ARCH-05); a worker comes with the
  first slice that needs one, and none of the five does as designed.
- **A script that removes or edits Amazon's nodes.** The stylesheet hides; No Sale changes nothing
  in the DOM in phase 1 (DV-01), and from phase 2 only the off attribute on `<html>`.
- **A watcher over the whole document** ([PERF-02](/audit/performance.md)).
- **Rules fetched from a server** ([SEC-03](/audit/security.md)): a change to Amazon's markup is a
  new version.
- **`host_permissions`, `scripting`, `tabs` or `activeTab`** (ARCH-06).
- **A page in the package to read the count:** the popup shows it from phase 2.
- **`exclude_matches` for the cart and checkout:** their addresses and markup were not audited, and
  no rule names their blocks; added if the owner's use shows a rule reaching them.
- **A cache of Playwright's Chromium in CI:** one more action to pin; added if the download's time
  matters.
- **Zod:** the decision above.
- **Firefox, Safari, other shops, Amazon outside the US, a price history:** the plan's "Not doing,
  and why".[^plan]
- **Tests that touch Amazon:** never; the saver runs by hand, at a person's pace
  ([CMP-04](/audit/compliance.md)).[^compliance]

## Open to the owner

The questions the users and the wireframes left open stay open: the approved plan stands until you
decide them, and a decision that changes the plan gets its row in the register. The rest are this
draft's recommendations, each for your word on the review page.

1. **Coupons, phase 3** (the users' item 4, the wireframes' item 2). Decided on 2026-12-13:
   "keep coupons visible" (DV-06).
2. **Sponsored cards, phase 4** (the users' item 5, the wireframes' item 3). Decided on 2026-12-13:
   "hide sponsored savings too" (DV-09); the "Sponsored" label stays.
3. **The badge list, phase 3** (the wireframes' item 4). The plan stands: your creative call.
   Recommended, for the build: prefer the badges Amazon's deals owner attribute names
   (`data-csa-c-owner="DealsX"`), which the stylesheet hides with no script; only a badge told by
   its text alone needs the wireframes' item 5, held hidden or a flash.
4. **The popup's words, phase 2** (the wireframes' item 8). The plan stands: your creative call.
5. **Reading the count on 2026-12-23** (the users' item 6). Recommended: on an Amazon tab, open
   DevTools' Console, set its context menu to "No Sale", and run
   `await chrome.storage.local.get("pagesChangedCount")`, the reading the end-to-end test makes; or
   build phase 2 before that date.
6. **The carousels' cards in phase 1** (the wireframes' item 6, DV-03). Recommended: as the audit
   says, their struck-through prices in phase 1 and their "List:" labels in phase 4. That leaves a
   label without its price on carousel cards for a while, against the wireframes' "Hidden means
   gone, whole"; the other way is to hide the row that holds both in phase 1.
7. **The fail-open guard:** rules written with `:has()`, as decided above.
8. **rolldown as the bundler,** pinned at 1.2.18 as a direct devDependency.
9. **A stored value checked without Zod:** an exception to the TypeScript conventions, for SEC-02.
10. **Chromium on your machine.** `make gate` runs the end-to-end check, which needs Playwright's
    Chromium: `npx playwright install chromium` is an install on your machine and waits for your
    go-ahead. Until then the gate says the machine is not set up for `ts-e2e`.
11. **The switch, phase 2:** the attribute the stylesheet reads, as decided above; phase 2
    confirms it.
12. **What the count counts** (the wireframes' item 12). Confirmed: a page load on which at least
    one rule of the page's own sale matched; a page with no sale does not move it, and a reload
    does.
13. **A page when the switch cannot be read** (the wireframes' item 13). Confirmed by the design:
    changed as before, since hiding is the stylesheet's default.
14. **A page whose only framing is in its carousels** (DV-09, 2026-12-13). Its carousels' savings
    are hidden, by your call, but the page is not counted: NS-01 counts sale pages decided on, and
    the product on it has no sale. The other way counts it, and the north star then rises with
    every carousel Amazon shows.
15. **What a screen reader says of the price paid**: settled by the owner's goal of 2026-12-22, "full
    keyboard and screen reader support" (DV-13). The rest of the review's calls are in
    [the review](/design-review/2026-12-13-zero-context.md).

The users' other open items (where you buy, P-03, an ad blocker's filter, the miss you accept,
Amazon outside the US, interviews) change nothing here.

[^plan]: The plan
[^problem]: The problem
[^users]: The users
[^wireframes]: The wireframes
[^audit]: The audit
[^audit-architecture]: "Audit: architecture"
[^data-quality]: "Audit: data quality"
[^performance]: "Audit: performance"
[^security]: "Audit: security"
[^compliance]: "Audit: compliance"
[^conventions]: TypeScript conventions
[^probe]: The extension probes
[^package]: The project's package file
[^lock]: The project's lock file
[^ci]: The CI workflow
[^project-setup]: The project's CI setup
[^checks]: The project's own checks
