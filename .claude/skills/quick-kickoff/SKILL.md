---
name: quick-kickoff
description: Switches the project into quick mode and runs the kickoff under it, so the same two documents as kickoff are written, the plan gets a clock, each gate is written in one pass to its minimum, one review comes after the eval case, then the tracer bullet. Use when the owner has about an hour to show a working feature (an interview, a time crunch) and starts it by name with the brief; never on the model's own initiative.
disable-model-invocation: true
metadata:
  version: "1.4.0"
---

# Kick off in quick mode

The owner types `/quick-kickoff` with the brief; nothing switches it on by itself. The whole ladder
in the Gates section of `docs/PLAN.md` still runs, every artifact in its order. What changes: each
gate is written in one pass, to the minimum its skill's quick-mode line states;
no go is asked between the gates; the owner reads each gate's digest as it lands and gives their
notes in one sitting after the eval case.

## 1. Run the kickoff to its minimum

Note the time (`date -u +%Y-%m-%dT%H:%MZ`): the clock starts there. Follow
`.claude/skills/kickoff/SKILL.md`, not repeated here:

- At most two questions, each with a recommendation, in one message; none the brief answers.
- `docs/PROBLEM.md` (`type: Problem`): one problem, its six parts a line each, the guesses marked.
- `docs/PLAN.md` (`type: Plan`): phase 1 is the tracer bullet, at most two slices follow, effort in minutes, the
  cut order first; its Requirements and Gates sections as the kickoff says.
- The `write-okf-concept` skill's rules hold: the frontmatter, `make docs-index`, `docs/log.md`.

## 2. Start the clock

`scripts/status.py --start-clock --since <the time noted>` writes the clock under a "Quick mode"
heading of `docs/PLAN.md`, the build green 35 minutes after unless the brief says otherwise
(`--minutes <n>`); with `one-shot` as the brief's first word, `--one-shot` puts the word in the
line. A gate skill that finds the clock holds its draft to its minimum and says what was left thin;
a draft not done at its clock is written as it is and committed.

## 3. Start the next gate at once

Commit the two documents, then start `audit-codebase` yourself. After `write-evals`, before the
tracer bullet, run `make review` and say its address (without a review page, list the drafts).

## One shot

With `one-shot` as the first word, the clock line reads `Quick mode on since <date and time>;
one-shot; the build green by <time>.` Ask no question: each takes its recommendation, and the
plan's decisions table says so ("taken in one shot"). The review comes after the build
instead: run `make review`, say its address and return every gate's digest.

"Ask first" stays: a push never; a paid run (a recording) only with a line `Paid: up to <amount>`
in the brief, under that amount, else a hand-written recording named as a stand-in; an install.

## Acceptance

- [ ] The clock stands on the first line under "Quick mode" in `docs/PLAN.md`, committed
- [ ] The kickoff's own acceptance holds
- [ ] At most two questions, or none in one shot, and at most two slices after the tracer bullet
- [ ] `audit-codebase` was started without asking
