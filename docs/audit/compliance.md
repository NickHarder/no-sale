---
type: Audit Area
title: "Audit: compliance"
description: What the Chrome Web Store's policies ask of this extension, what its own fee and privacy rules say, and what Amazon's robots file allows for saving test pages.
tags: [audit, compliance]
status: draft
generated: { by: claude-code/2.1.340, at: 2026-12-09T17:14:13Z }
sources:
  - id: policies
    resource: https://developer.chrome.com/docs/webstore/program-policies/policies
    title: Chrome Web Store, program policies (read 2026-12-09)
  - id: user-data-faq
    resource: https://developer.chrome.com/docs/webstore/program-policies/user-data-faq
    title: Chrome Web Store, user data FAQ (read 2026-12-09)
  - id: register
    resource: https://developer.chrome.com/docs/webstore/register
    title: Chrome Web Store, register as a developer (read 2026-12-09)
  - id: dashboard-privacy
    resource: https://developer.chrome.com/docs/webstore/cws-dashboard-privacy
    title: Chrome Web Store, the privacy practices tab (read 2026-12-09)
  - id: robots
    resource: https://www.amazon.com/robots.txt
    title: Amazon's robots file (read 2026-12-09)
---

# Audit: compliance

No model is called, so nothing is sent to a model provider, and the extension keeps no log. What
remains is the store's policies, for phase 5, and how the test pages are got.

### [CMP-01] The store counts website content as user data, even when it stays on the machine
- **Severity:** medium
- **Location:** the store's user data policy; the dashboard's privacy practices tab
- **Reproduction:** the user data FAQ names "Website content and resources" as user data and says
  "Extensions are required to disclose how they handle user data, even when data is processed or
  stored locally";[^user-data-faq] the dashboard asks for a single purpose description, a
  justification for each permission, a remote code answer and data usage boxes[^dashboard-privacy]
- **Impact on the project:** the extension reads Amazon's page content, so the listing needs a
  short privacy policy and accurate data boxes, or review can refuse it
- **Mitigation:** phase 5 writes a privacy policy saying that the page is read on the machine and
  nothing is kept or sent but a count, and a test holds the claim against the code

### [CMP-02] One narrow purpose, and no claim to be Amazon's
- **Severity:** medium
- **Location:** the store's policies on single purpose and on impersonation
- **Reproduction:** "An extension must have a single purpose that is narrow and easy to
  understand", and "don't represent that your product is authorized by, endorsed by, or produced by
  another company or organization, if that is not the case"[^policies]
- **Impact on the project:** the switch and the count serve the one purpose; a name or icon that
  looks like Amazon's would not pass
- **Mitigation:** the name stays "No Sale"; the listing says it works on Amazon's pages and is not
  made by Amazon; the icon uses no Amazon mark

### [CMP-03] The registration fee's amount is not on the store's own page
- **Severity:** low
- **Location:** the store's registration page
- **Reproduction:** the page asks the developer to "pay a one-time registration fee" and names no
  amount[^register]
- **Impact on the project:** the plan's phase 5 cost cannot be written as a number from a source
- **Mitigation:** the owner reads the amount on the registration screen at phase 5; the plan keeps
  it unwritten until then

### [CMP-04] Amazon's robots file does not shut product or search pages to every crawler
- **Severity:** info
- **Location:** the `User-agent: *` group of Amazon's robots file
- **Reproduction:** `curl -s https://www.amazon.com/robots.txt`, then the `User-agent: *` group:
  it disallows paths such as `/dp/shipping/` and `/dp/twister-update/`, and no rule matches
  `/dp/<id>` or `/s?k=`[^robots]
- **Impact on the project:** saving a handful of pages for tests, by hand or with the saver, at a
  person's pace, is within what the file allows
- **Mitigation:** the saver opens at most three products per search and is run by hand at each
  phase, never on a schedule; it reports a robot check and never works around one
