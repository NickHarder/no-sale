# No Sale

A Chrome extension that shows a sale price as the regular price and hides the savings, so a shopper judges the price on its own.

Instructions for any coding agent; Claude Code and Cursor read this file directly.

## Read first

1. `HANDOFF.md`: where things stand, what is settled, what is open for the owner.
2. `docs/index.md`: what the project knows, a level at a time. Open only what the task needs.

## Commands

| Command | What it does |
|---|---|
| `make tools` | The gate's tools at CI's versions. |
| `make bootstrap` | Once per clone: the gate's needs, the hooks. |
| `make gate` | Everything a push must pass; `make gate-lint`, one group. |
| `make checks` | The project's own checks (`scripts/checks.conf`); `make check C=<name>` runs one. |
| `make docs-index`, `make docs-touch` | The index files, after a change under `docs/`; a concept's `generated` stamp. |
| `make look-ahead` | Before a pull request: what else may have to change. |
| `make blockers` | What blocks the work; where the plan needs the owner. |
| `make status`, `make handoff-facts` | Where the work stands; what the handoff states. |
| `make pins`, `make links`, `make kit-drift`, `make doctor` | A moved pin; a dead address; a newer kit; machine readiness. |
| `make review` | The review dashboard; `apply-review` applies what you save. |
| `make help` | The full list. |

Run `scripts/gate.sh`, not an approximation. Hooks
(`.claude/settings.json`) ready a cloud session, refuse a `.env` read or a force-push, hold
writes after "stand by", and run the lint group before a turn that changed files ends: fix what
it names.

## Working rules

1. **Ask the owner before:** a paid model run (say the dollar estimate; a free replay first) ·
   anything on production · a `main` push, tag or deploy · any install on their machine.
2. **Commit locally at every checkpoint**, on a `feat/…` branch, with Conventional Commits. Never
   force-push; a red pipeline gets a commit on top.
3. **Test first.** Write the test or the eval case, watch it fail, then the code.
4. **Never weaken a check to make it pass.** A test, an eval expectation, a threshold or a baseline
   changes only with the reason stated in the same change.
5. **Tracer bullet, then vertical slices** (the build order below). **Every decision is defensible**   (the decision block of `write-okf-concept`).
6. **No secrets or sensitive data** in code, logs, traces, eval output, commits.
7. **Describe the current state:** no sprint or week names in code or configuration; history
   belongs in `docs/log.md`.
8. **Verify before claiming.** Read the source or run the command. Another AI's notes are input.
9. **The repository's documents are the source of truth, not memory:** a durable fact goes in its
   document in the same change.

## Knowledge

`docs/` is an Open Knowledge Format bundle the gate checks: write every document there with
`write-okf-concept`, never beside code. `make docs-reopen` is the owner's call;
`make docs-approve` runs only through their review (`REVIEW=`) or on their word.

## Code conventions

For every language in this repository:

1. **Names say what the thing is.** Long and descriptive, with the unit, and no abbreviation a
   newcomer must look up. The few exceptions are in the language's own rules.
2. **Assign once.** A new name for each intermediate value, so every stage shows in a debugger
   and a stack trace; never rebind a parameter or reuse a name. The few exceptions are in the
   language's own rules.
3. **Type everything**, with the language's strictest checking; an escape hatch gives its reason.
4. **Document as you go.** A doc comment on every module, class and function, changed with the
   behavior.

Read a language's rules, which say how these are checked, before you write or change a file in it:
- The TypeScript project lives in `.`: `docs/rules/typescript-conventions.md`.
## Skills

Work proceeds as a ladder of gates, the Gates section of `docs/PLAN.md`; the next gate does not
start until the last one's artifact is committed. Each gate has a skill (`.claude/skills/`): `kickoff` (`docs/PROBLEM.md`, `docs/PLAN.md`),
`audit-codebase` (`docs/AUDIT.md`), `define-personas` (`docs/USERS.md`), `sketch-wireframes`
(`docs/WIREFRAMES.md`), `plan-architecture`
(`docs/ARCHITECTURE.md`), `define-key-metrics` (`docs/KEY_METRICS.md`), `write-evals` (`evals/`).
Start one yourself only as its text allows; the hook asks before a second gate
run. `kickoff`, `quick-kickoff`, `audit-security` and `set-up-deploy` run only
on the owner's call, by name. The others: `align`, `interview-guide`, `handoff`, `status`, `apply-review`, `write-okf-concept`, and `look-ahead`, which closes
each pull request after the `reviewer` sub-agent reads it.

In quick mode, which only the owner's `/quick-kickoff` starts, the ladder runs against a clock under
the "Quick mode" heading of `docs/PLAN.md`, each gate in one pass to its skill's minimum. The owner
is the clock: nothing mechanical holds a gate to minutes, the `gate` agent's turn cap is the only
stop, and the Stop hook says the minutes left.

## Build order: tracer bullet, then vertical slices

- The first build gate after the architecture is a **tracer bullet**: one real feature, thin, through
  every layer the architecture names (input, logic, model call, storage, output, one test, one eval
  case, the gate, CI, and the deploy path if there is one, which the owner sets up with the
  `set-up-deploy` skill). It is done when the gate is green on it end to end.
- No second feature and no horizontal work (a complete data layer, a full API surface, a shared
  abstraction) starts before the tracer bullet is committed and green.
- After it, work proceeds one **vertical slice** at a time. A slice is one user-visible capability with
  its own test and eval case, and it leaves the gate green.
- A layer is widened only when a slice needs it.
- Anything the tracer bullet shows to be wrong in the architecture goes into the `docs/ARCHITECTURE.md`
  deviation register before the next slice starts.

## Rules the skills enforce

1. A finding without a reproduction is not a finding.
2. Every capability traces to a `docs/USERS.md` use case, a `docs/AUDIT.md` finding and an eval
   category.
3. A departure from the brief or the plan goes in the `docs/ARCHITECTURE.md` deviation register, with
   evidence and a substitute.
4. No product code exists before `docs/AUDIT.md` is written.
5. No horizontal work exists before the tracer bullet is green.
6. A test or an eval case is written, and seen to fail, before the code that makes it pass.
7. Every eval case names the use case or finding it guards and the key metric it feeds, by id.
   `make trace` prints the chain from the north star down, and the gate fails on an id that is
   defined nowhere.
8. The problem comes before the solution: each part of `docs/PROBLEM.md` names where it was heard
   or says `(guess)`, and a person's words are quoted as they said them, from an interview.

