---
type: Audit Area
title: "Audit: performance"
description: How soon Amazon's sale framing is on screen, against when an extension's script can act, and how heavy the pages are.
tags: [audit, performance]
status: draft
generated: { by: claude-code/2.1.340, at: 2026-12-09T22:19:35Z }
sources:
  - id: probe
    resource: ../../tools/probe-extension.ts
    title: The extension probes
  - id: saver
    resource: ../../tools/save-amazon-pages.ts
    title: The page saver
  - id: scripts-on-every-tab
    resource: https://developer.chrome.com/docs/extensions/get-started/tutorial/scripts-on-every-tab
    title: Chrome for Developers, scripts on every tab (read 2026-12-09)
---

# Audit: performance

The measure that matters here is not speed but time on screen: how long the shopper sees the
framing before it is gone.

### [PERF-01] The framing is on screen more than a second before a script at document_idle runs
- **Severity:** high
- **Location:** live Amazon product pages, in Playwright 1.63.0's Chromium, headless
- **Reproduction:** `node tools/probe-extension.ts timing https://www.amazon.com/dp/B0BQPNMXQV
  https://www.amazon.com/dp/B0CS3V8M9H https://www.amazon.com/dp/B0C33CHG99`, on 2026-12-09:[^probe]

  | Page | First paint | "Was" price exists | Script at document_idle runs |
  |---|---|---|---|
  | B0BQPNMXQV | 756 ms | 1,203 ms | 2,544 ms |
  | B0CS3V8M9H | 428 ms | 733 ms | 1,952 ms |
  | B0C33CHG99 | 336 ms | 727 ms | 2,051 ms |

  The "was" price and the savings are in the HTML the server sends, on all three.
- **Impact on the project:** a script that removes the framing shows it to the shopper for 1.2 to
  1.3 seconds first, on every page: long enough to read "-40%", which is the urge PS-01 is about
- **Mitigation:** the framing is hidden by the manifest's stylesheet, applied before the page is
  built ([ARCH-04](/audit/architecture.md)); the end-to-end test checks that the framing is not
  visible at the first paint, not only after the script

### [PERF-02] The pages are heavy, so a watcher must be narrow
- **Severity:** low
- **Location:** the saver's pages[^saver]
- **Reproduction:** `wc -c` and a count of opening tags on the eight saved pages: product pages are
  2.2 to 2.5 MB and 6,900 to 9,000 elements, search pages 0.9 to 1.3 MB and 4,700 to 6,900
- **Impact on the project:** a `MutationObserver` on the whole document fires on every change of a
  page this size; Chrome's tutorial warns that it "can have a performance cost, so use them
  sparingly and only observe the most relevant changes"[^scripts-on-every-tab]
- **Mitigation:** phase 1 needs no watcher (the stylesheet does the work); phase 3 watches only the
  price block, for a change of size or colour
