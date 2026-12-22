# No Sale

A Chrome extension that shows a sale price as the regular price and hides the savings, so a shopper judges the price on its own.

Start here:

- **You own the project:** [`HANDOFF.md`](HANDOFF.md), "Open, for the owner" first, then
  `make review` for what the gates drafted, then [`docs/log.md`](docs/log.md) for what changed and why.
- **You work on it, human or agent:** [`AGENTS.md`](AGENTS.md), then [`HANDOFF.md`](HANDOFF.md),
  then `docs/PLAN.md` once `kickoff` writes it, its Gates section the ladder.
- **You are new to it:** `docs/index.md`, which `make bootstrap` writes, then
  `docs/PLAN.md`, then [`docs/log.md`](docs/log.md).

## Use it in Chrome

```bash
npm ci            # once: the build and test tools
npm run build     # writes dist/: the manifest, the stylesheet, the content script, the popup
```

In Chrome, open `chrome://extensions`, turn on **Developer mode**, choose **Load unpacked** and pick
the `dist/` folder. Open an Amazon product page with a sale: you see one price, with no "List
Price", "Typical price", percentage or deal badge, and the cards of search results and of every
carousel, sponsored or not, show their price alone. Pressure lines go too: "Only 3 left in stock", "1K+ bought in past month", "In 20+ carts", "Selling fast" (`src/urgency-rules.ts`); the popup's "Hurry-up lines" can keep the low-stock ones, or all of them. Coupons stay as Amazon shows them. No Sale's icon in the toolbar, or
Alt+Shift+U, opens its switch, a second one for the shop in front, and the number of pages it changed. After `git pull`, run `npm run build` again and press the
reload arrow on No Sale's card in `chrome://extensions`.

On an Amazon product page, when another seller has the item new for less than the default seller,
one line under the price says so and links to Amazon's offers (`src/other-offers.ts`).
It also works on Walmart, Target, Best Buy, eBay and Etsy: their product pages and search results
lose their struck-through prices, "You save" lines and sale badges the same way
(`src/other-shops-rules.ts`). It runs on those six shops' US sites only (`src/shops.ts`), keeps
three numbers and the switch in Chrome's own storage, and sends nothing anywhere.

## Icons and store images

`src/icons/icon.svg` (and `icon-small.svg` for the 16-pixel toolbar icon) is the source of the
icons; `node tools/make-icons.ts` draws the PNGs the manifest names. After `npm run build`,
`node tools/make-store-images.ts` draws the store's screenshots and tiles into `store/images/`
from the real extension, on the made-up pages `store/demo-product.html` and
`store/demo-search.html`, so no image shows a real product or Amazon's look.

## Quick start

```bash
make bootstrap    # once per clone: what the gate needs, and the git hooks
make gate         # everything a push must pass; $0, offline
make pins         # has an action, a tool or a vendored library moved past its pin? Needs the network
```

## The kit's files

Most of `scripts/`, `.claude/`, the git hooks and the CI files came from the kit this project was
made from, and are maintained there: `make kit-update` brings its fixes. `scripts/kit_files.py` lists which
files are the kit's and unchanged, which need no reading to work on the product, and which are this
project's own. `make kit-clean` lists the layers of that tooling this project can turn off, and what
turning one off would remove.

## What's here

Skills, which Claude Code and Cursor both run from `.claude/skills/`:

| Skill | What it does | Who starts it | Writes |
|---|---|---|---|
| `kickoff` | Turns your brief into the problem it is for, said without the solution, then the plan, with the requirements and the gate ladder in it | You, by name | `docs/PROBLEM.md`, `docs/PLAN.md` |
| `quick-kickoff` | Quick mode: the same ladder in about an hour, each gate in one pass at its minimum, one review, then the tracer bullet | You, by name | what `kickoff` writes, then the clock in `docs/PLAN.md` |
| `audit-codebase` | Audits what the project builds on, one sub-agent per area, skipping the kit's unchanged files | An agent, once | `docs/AUDIT.md` |
| `define-personas` | The users, the moments in their day, the use cases | An agent, once | `docs/USERS.md` |
| `sketch-wireframes` | The screens, each drawn in text with its states and the use case it serves, and the flow between them | An agent, once | `docs/WIREFRAMES.md` |
| `plan-architecture` | Trust boundaries, one request traced, the tracer bullet | An agent, once | `docs/ARCHITECTURE.md` |
| `define-key-metrics` | One north star, its drivers and guardrails, each with a real source | An agent, once | `docs/KEY_METRICS.md` |
| `align` | Before a plan or a feature: what the repository settles, then only the questions that change the work, then the work | You, or an agent, when it fits | nothing: questions, then the work |
| `interview-guide` | Turns the guesses of `docs/PROBLEM.md` and `docs/USERS.md` into questions about the past, and the notes of each talk into evidence the documents cite | An agent, when it fits | `docs/interviews/` |
| `write-evals` | Eval cases planned from the north star down, each naming what it guards | An agent, once | cases under `evals/` |
| `handoff` | Says where things stand, so the next session starts from the repository | An agent, when it fits | `HANDOFF.md` |
| `look-ahead` | Closes a change in one pull request: what else has to change with it | An agent, when it fits | the documents, tests, handoff and log of the branch |
| `status` | Where the work stands and what blocks it: done, now, next, the share done with its denominator, a rough ETA in hours, what waits on you, from `make status` and `make blockers` | An agent, when it fits | nothing: a report |
| `joey` | A silly way to ask for a status update: `/joey` asks "How you doin'?", under a picture in braille text that the answer opens with, then a few plain lines on where the work stands, in chat; the full report is `status`'s | You, by name | nothing: a few lines |
| `write-okf-concept` | Keeps every document a concept of the bundle | An agent, when it fits | any document under `docs/` |
| `apply-review` | Carries the review you saved from the dashboard (`make review`) into the documents, and answers each verdict | An agent, when it fits | the documents, the review's answers, the log |
| `audit-security` | The slow security scan: secrets, static analysis, dependencies | You, by name | `docs/audit/security-review.md` |
| `set-up-deploy` | The deploy path through CI: dev on every merge, production after your approval | You, by name | the deploy workflow, a decision record, the handoff |

"An agent, once": a first run goes on its own; a second run, once its document exists, asks you
first.

The commands you will use most: `make bootstrap` once per clone, `make gate` before a push,
`make blockers` for what waits on you, `make docs-status` for where each document stands, and
`make docs-approve DOC=<file>` to approve one (yours alone). `make help` lists every command.
Your code's own lint and tests, in any language, go in `scripts/checks.conf`, one a line; the gate and
CI run them, and `make checks` lists them.

## Where to look

- [`HANDOFF.md`](HANDOFF.md): where things stand.
- [`AGENTS.md`](AGENTS.md): the working rules and conventions, for people and for coding agents.
- [`docs/index.md`](docs/index.md): what the project knows, a level at a time.
  The Gates section of `docs/PLAN.md`, which `kickoff` writes, is the gates this project moves through;
  `AGENTS.md` has the build order.
