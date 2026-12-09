---
type: Audit Area
title: "Audit: architecture"
description: Where Amazon puts a sale's framing in its product and search pages, and what Chrome's extension platform allows the extension to do about it.
tags: [audit, architecture]
status: draft
generated: { by: claude-code/2.1.340, at: 2026-12-09T22:19:34Z }
sources:
  - id: profile
    resource: ../../tools/profile-amazon-pages.ts
    title: The profile of saved Amazon pages
  - id: saver
    resource: ../../tools/save-amazon-pages.ts
    title: The page saver
  - id: probe
    resource: ../../tools/probe-extension.ts
    title: The extension probes
  - id: content-scripts
    resource: https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts
    title: Chrome for Developers, content scripts (read 2026-12-09)
  - id: storage-api
    resource: https://developer.chrome.com/docs/extensions/reference/api/storage
    title: Chrome for Developers, chrome.storage (read 2026-12-09)
  - id: declare-permissions
    resource: https://developer.chrome.com/docs/extensions/develop/concepts/declare-permissions
    title: Chrome for Developers, declare permissions (read 2026-12-09)
---

# Audit: architecture

What the extension builds on: Amazon's markup, read from eight pages the saver kept on 2026-12-09
(two searches, "wireless earbuds" and "air fryer", and the first three unsponsored sale results of
each),[^saver] and Chrome's Manifest V3 platform. The evidence for every finding was run in this
session; the commands are in each **Reproduction**.

### [ARCH-01] The sale framing of a product page sits in one block, under its own class names
- **Severity:** info
- **Location:** `#corePriceDisplay_desktop_feature_div`, inside `#apex_desktop`, on every one of
  the six product pages saved
- **Reproduction:** `node tools/save-amazon-pages.ts <folder> "wireless earbuds" "air fryer"`, then
  `node tools/profile-amazon-pages.ts <folder>`: on all six product pages the block holds the price
  paid as `.priceToPay`, the "was" price as `.basisPrice` (its label, "List Price:" or "Typical
  price:", and a struck-through `.a-text-price[data-a-strike="true"]`), and the share saved as
  `.savingsPercentage` ("-25%" to "-92%")[^profile]
- **Impact on the project:** the framing can be hidden by class without touching the element that
  carries the price paid; the price paid and the "was" price never share an element
- **Mitigation:** phase 1 hides `.basisPrice` and `.savingsPercentage` and leaves `.priceToPay`
  alone; a test holds that the price paid's text is the same before and after

### [ARCH-02] A product page carries the block more than once, some copies hidden
- **Severity:** medium
- **Location:** `#apex_desktop_newAccordionRow` and `#apex_desktop_usedAccordionRow` (hidden with
  `aok-hidden`) on product-4; `#apex_price` inside `#twister` (the size and colour choices) on all six
- **Reproduction:** the profile, as in ARCH-01: product-3 and product-4 each have two
  `#corePriceDisplay_desktop_feature_div` blocks and two savings ("-92%" and "-87%", "-50%" and
  "-53%"); every product page has one to four struck-through prices under `#apex_price` in the
  size and colour choices[^profile]
- **Impact on the project:** a rule that changes only the first block leaves the framing in the
  others, and the hidden row shows its framing when the shopper opens "Used"
- **Mitigation:** the rule applies to every match on the page, never to the first one; the
  size and colour choices' struck-through prices are hidden in phase 1 with the rest

### [ARCH-03] A content script declared in the manifest cannot `import`
- **Severity:** medium
- **Location:** the manifest's `content_scripts`, `js`
- **Reproduction:** `node tools/probe-extension.ts module-import` prints
  `{"probe":"module-import","scriptRan":false}`: a content script whose first line imports a
  helper never marks the page, after 5 seconds[^probe]
- **Impact on the project:** the TypeScript in `src/` cannot be shipped as separate modules; the
  starter's Vite build makes a web page, not an extension
- **Mitigation:** the architecture names a build that bundles each content script into one
  classic script in `dist/`, with the manifest copied beside it

### [ARCH-04] CSS listed in the manifest is applied before the page is built; scripts later
- **Severity:** high
- **Location:** the manifest's `content_scripts`, `css` and `run_at`
- **Reproduction:** Chrome's documentation: css files are "injected in the order they appear in
  this array, before any DOM is constructed or displayed for the page", while `document_idle`
  scripts are "guaranteed to run after the DOM is complete";[^content-scripts] measured on live
  pages in [PERF-01](/audit/performance.md)
- **Impact on the project:** a script alone removes the framing only after the shopper has seen it
- **Mitigation:** the framing is hidden by a stylesheet in the manifest from the first paint; a
  script handles only what CSS cannot select

### [ARCH-05] A content script can keep its count in `chrome.storage.local` with no worker
- **Severity:** info
- **Location:** the manifest's `permissions`
- **Reproduction:** Chrome's documentation lists `storage` among the APIs a content script can use
  directly, with a limit of 10 MB and the `storage` permission;[^storage-api] the kickoff's probe
  wrote and read a count from a content script in Playwright 1.63.0's Chromium
- **Impact on the project:** the tracer bullet needs no service worker and no messaging
- **Mitigation:** phase 1 keeps the count from the content script; a worker is added only when a
  slice needs one

### [ARCH-06] A manifest-declared content script needs no separate host permission
- **Severity:** info
- **Location:** the manifest's `content_scripts.matches`
- **Reproduction:** Chrome's documentation: host permissions are not required for "the injection
  of a content script declared in the manifest"[^declare-permissions]
- **Impact on the project:** the manifest names Amazon's pages once, in `matches`
- **Mitigation:** no `host_permissions` key; the install warning comes from `matches` alone

### [ARCH-07] Search cards and the product page's carousels carry their own struck-through prices
- **Severity:** low
- **Location:** `div[data-component-type="s-search-result"]` on search pages; the
  `sims-simsContainer_feature_div_*` carousels on product pages
- **Reproduction:** the profile: 10 of 16 cards and 14 of 16 cards of the two searches carry a
  struck-through price labelled "List:", "Typical:" or "Typical price:"; the first run's product-6
  carried six more in a "deals" carousel[^profile]
- **Impact on the project:** a struck-through price hidden there leaves its label ("List:") behind
- **Mitigation:** phase 1 hides every struck-through price on a product page; the labels and cards
  are phase 4's, which hides the row that holds both
