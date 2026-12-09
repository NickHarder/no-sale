---
name: status
description: Says where the work stands and what blocks it, in at most twelve lines, from `make status` (the branch and the time since its first commit, the gate documents committed, the plan's requirements by status, the plan's phases with their hours, the quick-mode clock) and `make blockers` (the gate, git, the next gate and what the hook would say, the documents and requirements that wait on the owner, the plan's `**You act:**` lines), plus the one thing only the session knows, which phase is in progress. Use when the owner asks where things are, how far along the work is, how long is left, what is blocked or what will need them; before starting a plan; after a checkpoint commit; when the agent is stuck; or about every hour in a long session. It reports only.
metadata:
  version: "1.1.0"
---

# Status: where the work stands, and what blocks it

Short, in numbers where there are numbers, and honest about what is a guess. Two scripts give the
numbers the repository can be asked for; this skill adds the one thing only the session knows,
which phase is in progress, and writes the report in at most twelve lines.

## Steps

1. Decide which phase of the plan is in progress, from this session's work and the commits on the
   branch. The plan is `docs/PLAN.md`, or the plan in this conversation; a plan under `docs/plans/`
   is named with `PLAN=<file>`.
2. `make status PHASE=<n>` (with `PLAN=<file>` for a plan under `docs/plans/`; the kit's own
   Makefile has the same target). It reads git and the documents, runs nothing else, and takes a
   second.
3. `make blockers` (the same `PLAN=` applies). It runs the gate, a few seconds; `--no-gate` on the
   script skips that when the gate has just run. Each `blocked:` and `waits:` line is what holds
   the work up now; `next:` names the gate that comes next and whether it may start on its own.
4. Write the report from their lines, each of these on a line of its own, leaving out one that has
   nothing to say:

   ```
   Status at <time, with its zone>, on <branch>: <commits> commits, <time> since the first.
   Done: <the phases done, or what this session finished>.
   Now: phase <n>, <its title>: <what is being done>.
   Next: <the next phase, or the gate the ladder names next>.
   Progress: <done> of <total> phases (<share>%); <met> of <rows> requirements met; gates <committed> of <total>.
   ETA: about <hours> h of work left, rough: <the plan's hours> at <pace>x the plan.
   Blocked now: <each blocked: or waits: line, who unblocks it, the command or the decision>.
   Needs you: <the next **You act:** line of the plan, or nothing until <the point>>.
   ```

5. Say in a word where a number comes from when it is not plain: the plan's hours, the
   requirements table, the clock.

## Ahead: where the plan will need the owner

When the owner asks what will need them, or before a plan starts, walk the plan once:

1. Find the current plan, the first of: the plan in this conversation (approved, or the plan-mode
   file); `docs/PLAN.md`'s phases; the newest file in `docs/plans/`; the handoff's open items.
2. Every `**You act:**` line is a point the plan already names: take it as written. `make
   blockers` lists those of `docs/PLAN.md`.
3. Walk every other step of the plan, in order, and ask of each whether it is one of these kinds.
   Name the kind, and the rule or command it comes from:

   | Kind | Where the rule is |
   |---|---|
   | paid run | "Ask first": say the dollar estimate, the free replay first |
   | production | "Ask first" |
   | push, tag or deploy | "Ask first" |
   | install on the owner's machine | "Ask first" (`make tools`, `brew`, a new package) |
   | second gate run | the hook before a skill call |
   | approval | `make docs-approve`, `make demo-approve`, `make demo-reopen` |
   | creative call | wording, pacing, look: the owner decides |
   | owner-only skill | `kickoff`, `quick-kickoff`, `audit-security`, `generate-demo`, `set-up-deploy`: called by name |
   | stand by | the owner said "stand by" |
   | credential or account | a key in `.env` (never read it), a login, a repository's access |
   | decision | a call only the owner makes: which proposal, which order, which default |

   `make blockers` groups the points ahead by this vocabulary (`scripts/okf/kinds.py`), a kind
   outside it as `other`, never failing on one, since a plan is the owner's words.

4. A step that needs the owner and has no `**You act:**` line: flag it as missing from the plan.
   A step you are unsure of: list it, marked "inferred". Report them as a table, most urgent
   first: `| When | What | Kind | Who | What unblocks it |`, then one line each for the next point
   where the owner must act and what can go on without them until then. Nothing found is an
   answer: say so in one line.

## Rules

- A share carries its denominator, always: "2 of 5 phases (40%)", never "40% done". A number the
  scripts did not print is not written.
- An ETA is hours of work, rounded to the half hour, and is called rough; it is never a time of
  day, and never a promise. With no phase done yet it is the plan's own hours, and says so. A pace
  over 1.5x the plan is said in the report: the plan's hours are stale, and the owner may want
  to cut.
- The pace is time worked, not the calendar: the commits since the plan was committed, a gap of
  over two hours between two commits left out as a break.
- In quick mode, the clock's minutes left come first.
- Report only: no gate run beyond `make blockers`, no document changed, no commit, no push, and
  nothing this lists approved, installed or paid for. The `handoff` skill writes "Open, for the
  owner"; this skill does not.
- One report about every hour in a long session, and none when nothing changed since the last
  one: then "no change since <time>" in one line. Nothing fires this skill by itself: the model
  picks it up from its description, the owner types `/status`, Claude Code's `/loop 30m /status`
  runs it on a clock, or the Stop hook asks for one once every sixty quiet minutes.
- Never read `.env` for anything here.
- A plan's point where the owner acts is a line of its own: `**You act:** <what> (<kind>)`. When
  you write a plan, mark each one so.
