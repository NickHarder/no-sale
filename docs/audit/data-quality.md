---
type: Audit Area
title: "Audit: data quality"
description: What the sale framing on Amazon's pages looks like across products, how plausible its "was" prices are, and what a saved page can and cannot show.
tags: [audit, data-quality]
status: draft
generated: { by: claude-code/2.1.340, at: 2026-12-13T03:30:35Z }
sources:
  - id: profile
    resource: ../../tools/profile-amazon-pages.ts
    title: The profile of saved Amazon pages
  - id: saver
    resource: ../../tools/save-amazon-pages.ts
    title: The page saver
---

# Audit: data quality

The project's data is Amazon's pages. The profile script, `tools/profile-amazon-pages.ts`, is the
committed and re-runnable profile: it reads each saved page with no script run and prints the
price paid, the "was" price, the savings, the badges, the coupons and every struck-through price
with the block that holds it.[^profile] It was run on the saver's eight pages of
2026-12-09.[^saver]

| Page | Price paid | "Was" price, as labelled | Saved |
|---|---|---|---|
| product-1 | $29.95 | List Price: $49.95 | -40% |
| product-2 | $19.97 | Typical price: $199.99 | -90% |
| product-3 | $23.98 | Typical price: $299.99 | -92% |
| product-4 | $59.99 | List Price: $119.99 | -50% |
| product-5 | $119.99 | List Price: $179.99 | -33% |
| product-6 | $89.98 | List Price: $119.99 | -25% |

### [DQ-01] Some "was" prices are implausible anchors
- **Severity:** info
- **Location:** `.basisPrice` of product-2 and product-3
- **Reproduction:** `node tools/profile-amazon-pages.ts <folder>` on the saver's pages: two of six
  product pages put a pair of earbuds sold at $19.97 and $23.98 beside a "Typical price" of $199.99
  and $299.99, saving 90% and 92%[^profile]
- **Impact on the project:** the framing the extension removes is sometimes not a past price at
  all; this is the urge of PS-01 at its strongest, and the case a test must hold
- **Mitigation:** a saved-page case of phase 1 is one of these pages

### [DQ-02] A price is written twice, once for the eye and once for a screen reader
- **Severity:** low
- **Location:** `.a-price` and `.a-text-price`: an `aria-hidden` visible copy and an `.a-offscreen`
  copy, on every page
- **Reproduction:** the profile's `basisPriceTexts` read "List Price: $49.95$49.95": the label, then
  the same price twice[^profile]
- **Impact on the project:** a rule that hides only the visible copy leaves a screen reader saying
  "List Price"; a test that reads text sees the price twice
- **Mitigation:** hide the whole `.basisPrice` and `.savingsPercentage` element, both copies with
  it; tests compare the `.a-offscreen` text

### [DQ-03] A selector for "the price" can pick the "was" price
- **Severity:** medium
- **Location:** `#corePrice_feature_div .a-price` on product-2 and product-3
- **Reproduction:** the profile's first selector for the price paid also matched `$199.99` and
  `$39.99` on those pages, the "was" price and another offer's price[^profile]
- **Impact on the project:** a test that finds "the price" too broadly could pass with the wrong
  price shown, which breaks the first invariant
- **Mitigation:** the price paid is read from `.priceToPay` alone, in the tests and in the code

### [DQ-04] Not every badge is a sale
- **Severity:** low
- **Location:** `.a-badge-text` on the search pages
- **Reproduction:** the profile's badges on both searches: "Overall Pick", "Holiday deal" and "Deal
  selling fast"[^profile]
- **Impact on the project:** hiding every badge would remove Amazon's own recommendation, which is
  not sale framing
- **Mitigation:** phase 3 names the deal badges to hide by their text and owner
  (`data-csa-c-owner="DealsX"`), and a case holds that "Overall Pick" stays

### [DQ-05] The sample is small, from one day, and every page in it is a sale
- **Severity:** medium
- **Location:** the saver's selection: unsponsored cards that show a struck-through price
- **Reproduction:** `index.json` of the saver's run lists 8 pages, each with at least two
  struck-through prices[^saver]
- **Impact on the project:** the saved pages cannot show a product page with no sale, a lightning
  deal, a coupon on the product page, another locale or a page after a size is picked
- **Mitigation:** phase 1 adds a page with no sale before its code (the wrong answer first); phase 3
  saves a lightning deal and a coupon page; the saver runs again at each phase
