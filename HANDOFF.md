# Handoff: No Sale

If you are picking this work up, human or model: read this file top to bottom first. The `handoff` skill
refreshes it; it describes the current state.

Last updated: 2026-12-09, after phase 4. The gates 0 to 5 are drafted, and the plan's phases 1 to 4
are built and green; phase 5, the Chrome Web Store listing, waits on the owner's account.

## Where things stand

| Area | State | Proof |
|---|---|---|
| Gate 0, the kickoff | `docs/PROBLEM.md` and `docs/PLAN.md`, approved by the owner on 2026-12-09; the plan's Requirements statuses changed since, so it waits for approval again | `make docs-status` |
| Gates 1 to 5 | `docs/AUDIT.md` with five areas, `docs/USERS.md`, `docs/WIREFRAMES.md`, `docs/ARCHITECTURE.md`, `docs/KEY_METRICS.md`: drafts, written by agents, none approved | `scripts/okf_bundle.py check docs --repository .` |
| Phase 1, the tracer bullet | The manifest's stylesheet, written from `src/sale-framing-rules.ts`, hides the "was" price, the share saved and the struck-through prices of a product page before the first paint; the content script counts the page | `make gate` (`ts-unit`, `ts-e2e`) |
| Phase 2, the switch | The toolbar popup turns No Sale off and on and shows the counts; every rule waits on `html:not([data-no-sale-off])` | `ts-e2e`, the switch case |
| Phase 3, the rest of the framing | Deal badges and the countdown inside them are hidden; Amazon's Choice stays; a redraw after load shows nothing, so no watcher | `ts-e2e`, the redraw case |
| Phase 4, search results | Each card keeps its price paid and loses its struck-through row and deal badge; cards added on scroll are covered; searches and product pages opened from them are counted | `ts-e2e`, the search case |
| More shops | Walmart, Target, Best Buy, eBay and Etsy beside Amazon, each with rules read from its live pages on 2026-12-18 ([DV-11](docs/ARCHITECTURE.md)) | `ts-unit` (`tests/other-shops.test.ts`), `ts-e2e` (the shops case) |
| Phase 5, the store | Not started: it needs the owner's developer account and fee | `make blockers` |
| CI | GitHub Actions; `checks` runs `ts-e2e` with Chromium, which `.github/actions/project-setup/action.yml` installs | Pull requests 1 to 6 green and merged; 7 (sponsored savings) and 8 (the review's fixes, on top of 7) open, CI refused by the account's billing |

## Open, for the owner

- **Load it and shop.** `npm ci && npm run build`, then `dist/` as an unpacked extension in Chrome
  (the README says how). The first kill date is 2026-12-23: read the count in the popup then.
- **Review the drafts.** `make review` opens the dashboard on every drafted document; each ends with
  an "Open to the owner" section of the calls made in your place.
- **Decide the order of phase 4's counts** (`docs/KEY_METRICS.md`). Coupons (DV-06, kept) and
  sponsored savings (DV-09, hidden) are decided: your calls of 2026-12-13.
- **A call made for you, with DV-09:** a product page whose only framing is in its carousels has
  them hidden but is not counted in "pages changed" (NS-01), since the product on it has no sale.
  Say if it should count (the architecture's open item 14).
- **The zero-context review** (`docs/design-review/2026-12-13-zero-context.md`): five reviewers
  with no context read No Sale as built. Its plain defects are fixed; nine calls are yours, among
  them what a screen reader says of the price paid (DV-10), credit-card offers with a struck
  price, the pages it does not touch, the popup's switch and words, and the icon (three drafts).
- **The popup's words and look** are drafts: the plan makes them your creative call; the review
  drafts three voices and three directions.
- **GitHub Actions will not start**: every job of pull requests 7 and 8 was refused with "recent
  account payments have failed or your spending limit needs to be increased". Fix it under
  Billing & plans; the jobs are then re-run and the two merge on green.
- **Approve the plan again** after its Requirements statuses moved, with `make docs-approve
  DOC=docs/PLAN.md`, if they are right.
- **Phase 5:** register as a Chrome Web Store developer (its fee is read on the registration
  screen: the store's page gives no amount).

## How to check your work

```bash
make bootstrap    # once per clone
make gate         # everything a push must pass, the end-to-end test in Chromium included
npm run build     # the extension in dist/
```

The tools in `tools/` save, trim and profile Amazon pages, and probe the platform; each says how to
run it in its first lines.

## Rules

In `AGENTS.md`, this project's own included: every session reads that file.

## Where everything is

- `src/`: the extension. `sale-framing-rules.ts` is the one source of what is hidden; the build
  writes the stylesheet from it. `content-script.ts` reads the switch and counts; `popup.*` is the
  switch; `settings.ts`, `pages-changed-count.ts` and `search-counts.ts` hold what is stored.
- `tools/build-extension.ts`: writes `dist/`. `tools/save-amazon-pages.ts`,
  `tools/trim-saved-page.ts`, `tools/profile-amazon-pages.ts`, `tools/probe-extension.ts`: the
  audit's tools, run by hand.
- `tests/pages/`: trimmed Amazon pages saved signed out, listed in `index.json` with what each shows.
  `tests/*.test.ts` run in `ts-unit`; `tests/extension.e2e.ts` in `ts-e2e`.
- `docs/index.md`: what the project knows; the Gates section of `docs/PLAN.md` is the ladder.
- `docs/log.md`: what changed and why, newest first.
- `.copier-answers.yml`: the kit's source, `gh:NickHarder/ai-kit`, at v0.43.0.

## Do not commit

In `AGENTS.md`. Also: a saved Amazon page that was not trimmed, or was saved signed in;
`tests/saved-pages.test.ts` fails on a name greeting or a delivery line.

## Settled; do not reopen without the owner

- The four answers of the kickoff, 2026-12-09, in the plan's "Decisions locked with the owner":
  Chrome desktop, the owner first and then the Chrome Web Store, Amazon first, no fixed date.
- The framing is hidden by the manifest's stylesheet, never removed by a script: it is on screen
  over a second before a script can act (the audit's PERF-01; the architecture's DV-01).

## Known limitations

- Amazon renames a class and the framing shows again, live, while every saved page still passes;
  the saver run again at each phase is how that is seen (the audit's DQ-05).
- A network chunk that ends between the savings and the price paid could show the savings for one
  frame (the architecture's DV-08).
- No interview exists: every persona and use case is a guess until someone who is not the builder
  confirms it (`interview-guide`).
- The count reads high on a reload and can lose one when two tabs load at once.

## History

In `docs/log.md`, newest first.
