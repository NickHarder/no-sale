---
type: Audit
title: "Audit: what No Sale builds on"
description: The audit of Amazon's sale pages and Chrome's extension platform that No Sale builds on, with what each finding changes in the plan.
tags: [audit]
status: draft
generated: { by: claude-code/2.1.340, at: 2026-12-09T17:14:13Z }
sources:
  - id: plan
    resource: /PLAN.md
    title: The plan
---

# Audit: what No Sale builds on

Scope: the project at commit e4dd05a, compared with the kit at v0.43.0 (gh:NickHarder/ai-kit): 111 unchanged kit files skipped, 3 changed kit files read as diffs, 0 kit files removed, 5 of the project's own files read whole.

The project has no code of its own yet, so this audit is of what it will build on: Amazon's product
and search pages, read from eight pages saved on 2026-12-09 and three live ones, and Chrome's
Manifest V3 platform and Web Store policies, read from Chrome's own documentation the same day.
The tools that produced the evidence are committed under `tools/`: the page saver, the profile and
the extension probes.

## Summary

The extension is possible, but not in the way the plan assumed.
The plan had a script remove the sale framing once the page was ready. On three live Amazon
product pages, the "was" price and the percentage saved existed 0.7 to 1.2 seconds after the page
started, and a script at the ordinary moment ran 1.2 to 1.3 seconds after that. The shopper would
read "-40%" before it disappeared, on every page. That is the urge the problem is about, so the
design changes: Chrome applies a stylesheet listed in the manifest before the page is built, and
the framing is hidden by that stylesheet from the first paint. A script is kept only for what a
stylesheet cannot select. The end-to-end test must check the first paint, not only the page once
the script has run ([PERF-01](/audit/performance.md), [ARCH-04](/audit/architecture.md)).

The markup makes this practical. On all six product pages saved, the sale framing lives in one
block under its own class names: the "was" price as `.basisPrice`, the share saved as
`.savingsPercentage`, and the price paid as `.priceToPay`, never in the same element as the
others. The framing can be hidden without touching the price, which keeps the first invariant
testable. But the block appears more than once on a page, some copies hidden until the shopper
opens "Used", and the size and colour choices carry struck-through prices of their own, so every
rule applies to every match ([ARCH-01, ARCH-02](/audit/architecture.md)).

The data shows the problem at its strongest. Two of six product pages set earbuds sold at
$19.97 and $23.98 beside a "Typical price" of $199.99 and $299.99: savings of 90% and 92%. One of
these pages becomes a test case. Two traps for the tests were found too: a price is written twice,
once for a screen reader, so the whole element must be hidden; and a broad selector for "the price"
picks up the "was" price, so the price paid is read from `.priceToPay` alone
([DQ-01 to DQ-03](/audit/data-quality.md)).

Two platform facts shape the build. A content script declared in the manifest cannot import
another file, so the build must bundle each script into one file; and a content script can keep
its count in Chrome's extension storage directly, so the tracer bullet needs no background worker
([ARCH-03, ARCH-05](/audit/architecture.md)). Nothing reaches a shopper from npm: the project has
no runtime dependency, and the one high advisory in its development tools was fixed before this
audit ([SEC-02](/audit/security.md)).

The extension can read the shopper's name and delivery address on every Amazon page. It must read
only the price block and the cards, keep only a count and the switch, and never commit a saved
page that holds a name ([SEC-01](/audit/security.md)). For the store, in phase 5, the policies
count page content as user data even when it stays on the machine, so the listing needs a short
privacy policy; the name must not suggest the extension is Amazon's; and the registration fee's
amount is not on the store's own page ([CMP-01 to CMP-03](/audit/compliance.md)).

The sample is small, from one day, and all sales: phase 1 adds a page with no sale first.

## How this changes the plan

| Finding | The decision it forces |
|---|---|
| PERF-01, ARCH-04 | The framing is hidden by a stylesheet in the manifest, applied before the page is built; phase 1's end-to-end test checks the first paint. The plan's phase 1 named a script that runs once the page is ready: the architecture records the change in its deviation register |
| ARCH-01, DQ-03 | The rule hides `.basisPrice` and `.savingsPercentage` and never touches `.priceToPay`; tests read the price paid from `.priceToPay` alone |
| ARCH-02 | Every rule applies to every match on the page, hidden rows and the size and colour choices included |
| ARCH-03 | The architecture names a build that bundles each content script into one file in `dist/` |
| ARCH-05 | Phase 1 keeps its count from the content script, with no background worker |
| ARCH-06 | The manifest has no `host_permissions` key; `matches` names Amazon's pages once |
| ARCH-07 | Phase 1 hides every struck-through price on a product page; the labels left on cards are phase 4's |
| DQ-01 | A saved-page case of phase 1 is a page with an implausible "Typical price" |
| DQ-02 | The whole element is hidden, so a screen reader does not read the "was" price either |
| DQ-04 | Phase 3 hides deal badges by what they say and who owns them; a case holds that "Overall Pick" stays |
| DQ-05 | Phase 1 adds a product page with no sale before its code; later phases save the pages this sample lacks |
| PERF-02 | Phase 1 needs no watcher; phase 3 watches the price block alone |
| SEC-01 | The code reads only the price block and cards and stores only counts and the switch; a test fails on a saved page that holds a name greeting |
| SEC-02 | Runtime dependencies stay at none; CI's `npm audit` stays |
| SEC-03 | Changes nothing: the selectors ship in the package |
| SEC-04 | The count lives in `chrome.storage.local`, never `localStorage` |
| CMP-01 | Phase 5 writes a privacy policy and fills the data boxes; a test holds the policy against the code |
| CMP-02 | The name stays "No Sale"; the listing says it is not made by Amazon |
| CMP-03 | Phase 5's fee stays unwritten until the owner reads it on the registration screen |
| CMP-04 | Changes nothing: the saver stays a by-hand tool, at most three products a search |

## Architecture

| Id | Severity | Finding | Response |
|---|---|---|---|
| ARCH-01 | info | The sale framing of a product page sits in one block, under its own class names | Hide by class; the price paid is never touched |
| ARCH-02 | medium | The block appears more than once, some copies hidden | Every rule applies to every match |
| ARCH-03 | medium | A manifest content script cannot `import` | A bundling build |
| ARCH-04 | high | Manifest CSS applies before the page is built; scripts later | Hide with the stylesheet |
| ARCH-05 | info | Extension storage works from the content script directly | No worker in phase 1 |
| ARCH-06 | info | No host permission needed beside `matches` | No `host_permissions` key |
| ARCH-07 | low | Cards and carousels carry their own struck-through prices | Phase 1 hides them on product pages; phase 4 the rest |

The findings in full: [the architecture area](/audit/architecture.md).

## Data quality

| Id | Severity | Finding | Response |
|---|---|---|---|
| DQ-01 | info | Some "was" prices are implausible anchors (90% and 92% off) | One becomes a test case |
| DQ-02 | low | A price is written twice, once for a screen reader | Hide the whole element |
| DQ-03 | medium | A broad selector for the price picks the "was" price | Read the price paid from `.priceToPay` |
| DQ-04 | low | Not every badge is a sale | Hide deal badges by text and owner |
| DQ-05 | medium | The sample is small, one day, all sales | Add a no-sale page first; save more each phase |

The findings in full, with the profile's table: [the data quality area](/audit/data-quality.md).

## Performance

| Id | Severity | Finding | Response |
|---|---|---|---|
| PERF-01 | high | The framing is on screen over a second before a script runs | Hide with the stylesheet; test the first paint |
| PERF-02 | low | The pages are heavy (2.2 to 2.5 MB, up to 9,000 elements) | Watch only the price block |

The findings in full, with the timings: [the performance area](/audit/performance.md).

## Security

| Id | Severity | Finding | Response |
|---|---|---|---|
| SEC-01 | medium | The pages carry the shopper's name and location | Read only the price block; no name in a fixture |
| SEC-02 | info | No runtime dependency; development ones clean | Keep it so |
| SEC-03 | info | All code must be in the package | Selectors ship in the package |
| SEC-04 | low | `localStorage` is shared with Amazon | Use `chrome.storage.local` |

The findings in full: [the security area](/audit/security.md).

## Compliance

| Id | Severity | Finding | Response |
|---|---|---|---|
| CMP-01 | medium | The store counts page content as user data | A privacy policy at phase 5 |
| CMP-02 | medium | One narrow purpose, no claim to be Amazon's | The name and listing say so |
| CMP-03 | low | The fee's amount is not on the store's page | Read at registration |
| CMP-04 | info | Amazon's robots file allows product and search pages | The saver stays by hand |

The findings in full: [the compliance area](/audit/compliance.md).

## Test-data defense

The tests use pages saved from Amazon, signed out, trimmed to the blocks a test needs. They are
real, not synthetic: the saver (`tools/save-amazon-pages.ts`) reproduces them, though Amazon's deals
change daily, so a page saved again is a new case, not the same one. A trimmed page cannot show
what Amazon's scripts do after load (a size picked, a countdown ticking): those are the end-to-end
test's, in Chromium, and phase 3's. Their flaw that becomes a product failure: Amazon renames a
class, the saved pages still pass, and the live page shows its framing again. The extension then
fails open, as the first invariant requires, and the saver run at each phase is how the drift is
seen.
