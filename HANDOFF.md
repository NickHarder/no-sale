# Handoff: No Sale

If you are picking this work up, human or model: read this file top to bottom first. The `handoff` skill
refreshes it; it describes the current state.

Last updated: 2026-12-09, after the kickoff (gate 0).

## Where things stand

| Area | State | Proof |
|---|---|---|
| Scaffold | Created from the kit at v0.43.0, TypeScript only, no eval harness | `.copier-answers.yml`, `scripts/kit.conf` |
| Gate | Green | `make gate` |
| Gate 0, the kickoff | `docs/PROBLEM.md` (PS-01) and `docs/PLAN.md` (five phases, the tracer bullet first), both drafts | `scripts/okf_bundle.py check docs` |
| Next gate | `audit-codebase`, once gate 0 is committed | `make blockers` |

## Open, for the owner

- Read `docs/PROBLEM.md` and `docs/PLAN.md`, and approve them or say what changes.
- Create the empty GitHub repository and add it to the session, or say that the agent creates it.

## How to check your work

```bash
make bootstrap    # once per clone
make gate         # everything a push must pass
```

## Rules

In `AGENTS.md`, this project's own included: every session reads that file.

## Where everything is

- `AGENTS.md`: instructions for coding agents (commands, working rules).
- `docs/index.md`: what the project knows, a level at a time; the Gates section of `docs/PLAN.md` is
  the gates, and `AGENTS.md` the build order.
- `docs/log.md`: what changed and why, newest first.
- `.claude/skills/`: the skill behind each gate.
- `scripts/gate.sh`: the one definition of what a push must pass.

## Do not commit

In `AGENTS.md`.

## Settled; do not reopen without the owner

The four answers of the kickoff, 2026-12-09, in the plan's "Decisions locked with the owner": Chrome desktop,
the owner first and then the Chrome Web Store, Amazon first, no fixed date.

## Known limitations

Nothing yet.

## History

In `docs/log.md`, newest first.
