---
type: Audit Area
title: "Audit: security"
description: What the extension can see on Amazon's pages, what it may keep, the dependencies it ships, and the platform's rule on remote code.
tags: [audit, security]
status: draft
generated: { by: claude-code/2.1.340, at: 2026-12-09T22:19:35Z }
sources:
  - id: content-scripts
    resource: https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts
    title: Chrome for Developers, content scripts (read 2026-12-09)
  - id: storage-api
    resource: https://developer.chrome.com/docs/extensions/reference/api/storage
    title: Chrome for Developers, chrome.storage (read 2026-12-09)
  - id: remote-code
    resource: https://developer.chrome.com/docs/extensions/develop/migrate/improve-security
    title: Chrome for Developers, improve extension security (read 2026-12-09)
  - id: package-lock
    resource: ../../package-lock.json
    title: The project's lock file
---

# Audit: security

The extension has no server, no account and no secret, so the questions are what it can read on a
shopper's page, what it keeps, and what it ships.

### [SEC-01] The pages the extension runs on carry the shopper's name and location
- **Severity:** medium
- **Location:** `#nav-link-accountList-nav-line-1` ("Hello, sign in" signed out, the shopper's name
  signed in) and `#glow-ingress-line2` (the delivery location) in Amazon's header, on every page
- **Reproduction:** `grep -o 'nav-link-accountList-nav-line-1[^>]*>[^<]*' product-1.html` on a
  saved page prints `Hello, sign in`; the element is the same one that greets a signed-in shopper
  by name (the signed-in page was not fetched from here)
- **Impact on the project:** a content script on Amazon can read the whole page, the shopper's
  details included: the documentation says content scripts "are able to read details of the web
  pages"[^content-scripts]
- **Mitigation:** the code reads only the price block and the cards; it stores only counts and the
  switch; saved pages are fetched signed out, and a test fails on a fixture that holds a name
  greeting or a delivery address

### [SEC-02] The project ships no runtime dependency, and its development ones are clean
- **Severity:** info
- **Location:** `package.json`, `package-lock.json`[^package-lock]
- **Reproduction:** `npm ls --omit=dev` lists no package; `npm audit --audit-level=high` reports 0
  vulnerabilities, after `ws` was moved from 8.22.2 to 8.23.1 for GHSA-37g9-w4hg-h9qr, which had
  failed the first CI run on `main`
- **Impact on the project:** nothing from npm reaches a shopper's browser, unless a phase adds it
- **Mitigation:** keep runtime dependencies at none; CI's `npm audit` stays in the gate

### [SEC-03] Every line the extension runs must be in its package
- **Severity:** info
- **Location:** the build's output, `dist/`
- **Reproduction:** Chrome's documentation: "In Manifest V3, all of your extension's logic must be
  part of the extension package. You can no longer load and execute remotely hosted
  files"[^remote-code]
- **Impact on the project:** none for the design; it rules out loading rules or code from a server
- **Mitigation:** the selectors ship in the package; a change to Amazon's markup is a new version

### [SEC-04] Storage the content script shares with Amazon is Amazon's to read
- **Severity:** low
- **Location:** `localStorage` against `chrome.storage.local`
- **Reproduction:** Chrome's storage documentation: "Content scripts share storage with the host
  page", and `chrome.storage` is "exposed to content scripts" by default[^storage-api]
- **Impact on the project:** a count kept in `localStorage` would be readable and writable by
  Amazon's own scripts
- **Mitigation:** the count and the switch live in `chrome.storage.local` only
