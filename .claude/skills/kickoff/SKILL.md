---
name: kickoff
description: Turns a brief, a PRD or a planning conversation into docs/PROBLEM.md (the problem, for whom, said without the solution), docs/PLAN.md (tracer bullet first, then vertical slices, with every requirement in its Requirements table and the gate ladder in its Gates section). Use when starting a new project or a new phase of work, before any other gate skill and before any code is written.
disable-model-invocation: true
metadata:
  version: "3.0.0"
---

# Kick off a project or a phase

Produce two things, in this order, and write no product code:

1. `docs/PROBLEM.md`: the problem worth solving, for whom, said without the solution.
2. `docs/PLAN.md`: the plan the owner approves, with every requirement, where it will be met and
   how that will be proved (its Requirements table), and the gate ladder adjusted to this project
   (its Gates section).

Both are concepts of the knowledge bundle in `docs/`. `docs/PROBLEM.md` carries `type: Problem` and
`docs/PLAN.md` carries `type: Plan`. The `write-okf-concept` skill has the rules for the
frontmatter, the index and the log.

The brief is the file or text given with this command. If none was given, ask for it. If the brief is a
PDF that cannot be read here, say so and ask for the text; do not plan from a title.

The brief and every answer the owner gives are quoted as typed: `scripts/owner_words.py` prints the
owner's prompts of this session with their times, from the transcript, so that a `/compact` loses
none of their words.

## Step 1: read the brief and list what it requires

Read the whole brief. Extract every requirement, hard gate, deliverable and deadline into a table:

| Id | Requirement (the brief's own words, shortened) | Where in the brief | Due |
|---|---|---|---|

Mark the hard gates (what must exist before something else may start). Convert every relative date to
an absolute date and time zone.

## Step 2: verify the ground

Before planning, check what is actually there, read-only: the repository, the tools on the machine, any
system the brief builds on, the provider and deploy accounts. Record each fact with its evidence
(`path:line`, a command and its output). A fact that changes the plan goes into the plan's Context; a
guess does not go in at all.

## Step 3: ask the owner what is theirs to decide

Stack, deploy target, model choices, budget, what to cut. Ask as the `align` skill does: once, at
most four questions whose answers change the plan, each with a recommendation, after saying what
step 2 found. Record the answers with the date. Do not reopen them later unless the evidence changes.

## Step 4: write `docs/PROBLEM.md`

A brief usually names a solution ("an agent that drafts the note"). Before the plan, write the
problem it is for: what is true for someone else, so that every later question is "what would make
this go away?" and not "how do we get people to want this?". The solution comes last.

Write each problem under a heading that defines its id, `### PS-01: <who>, <the job>`, with its six
parts, each a line that opens with its bold label:

- **Who:** a specific role in a specific context, specific enough to picture their day
- **Struggles to:** the job they are trying to get done
- **When:** the moment, and how often it happens
- **Because:** the root cause, not the symptom
- **Today they:** the workaround they use now
- **Which costs:** what the workaround costs them, in time, money or risk

Name no technology in any part: no AI, agent, model, LLM, app, platform, dashboard or "automate".
Each part ends with a footnote to where it was heard (a source in `sources`: the brief, an
interview under `docs/interviews/`, a support ticket) or with `(guess)`. A guess is honest; an
unmarked one is not. Most parts of a first statement are guesses: the `interview-guide` skill turns
them into questions for the people who have the problem. The gate notes a part that names no source
and is not marked `(guess)`.

Read the statement back without the brief: if it does not say what to build, it is not yet doing
its work. Keep one problem unless the brief serves two different people. Every use case of
`docs/USERS.md` names the problem it serves (`Serves: PS-01`), and the gate fails on an id that is
defined nowhere.

## Step 5: write `docs/PLAN.md`

Sections, in this order:

1. **Context.** Why this work exists, the problem it is for (`PS-01`, in a line), the deadline, and
   the verified facts from step 2.
2. **Decisions locked with the owner (date).** A table: decision, choice.
3. **Invariants.** What is never cut, whatever happens to the schedule.
4. **Requirements.** The table of step 6.
5. **Gates.** The ladder of step 7.
6. **Phases.** See the build-order rules below.
7. **Beliefs.** What the plan bets on and nobody has seen a user do, a row each under
   `| Id | Belief | Because | Phase | What the user did | Revised to |`: "We believe X for Y will
   cause Z", and "because they told us W", with the interview. In front of a real user, watched and
   not explained, the row says what they did; a wrong belief gets "Revised to", the next phase
   starts from it, and a failure is fixed in the belief, then in the code.
8. **Cut order.** What goes first if time runs short, ranked by pain: each item names the problem
   or the use case it leaves unserved (`PS-01`, or `UC-02` once `docs/USERS.md` defines it), and
   the part that removes the problem's pain is cut last. Protect the part that removes the pain,
   not the clever part.
9. **Budget.** Dollars per phase for paid model runs; say "no cost, no model calls" where that is true.
10. **Verification.** The exact commands that prove the whole thing works (`make gate`, a live check).
11. **Not doing, and why.**

### Build order: tracer bullet, then vertical slices

- **Phase 1 is always the tracer bullet.** Name the one feature, the layers it crosses (input, logic,
  model call, storage, output, one test, one eval case, the gate, CI, and the deploy path if there is
  one), and the single command that proves it works end to end. Keep the feature thin: it exists to
  prove the architecture, not to impress.
- **Every later phase is a vertical slice:** one user-visible capability, with its own test and eval
  case, that leaves the gate green.
- **Reject a plan whose phases are layers.** "Build the data layer", "build the API", "add tests" are
  not phases. If a draft has one, rewrite it as the slices that need that layer.
- A layer is widened only when a slice needs it.

Each phase states: **Files** · **Tests and eval cases** (written first) · **Verify** (exact commands) ·
**Effort** (about how many hours) · **Cost** (dollars) · **Belief tested** (the riskiest belief the
phase bets on, by its id in the Beliefs table: the tracer bullet proves the architecture and names
one too) · **Signal** (what a real user does, not says, that confirms the belief or kills it) ·
**Kill criteria** (the number and the date at which the phase stops: once the date passes, a
**Decision:** line says scale, iterate or sunset, and why) · and, on a line of its own for each
point where the owner must act or approve, `**You act:** <what> (<kind>)`: a paid run, a push, an
install, an approval, a creative call. `make blockers` lists those lines and a phase past its kill
date.

## Step 6: the Requirements section of `docs/PLAN.md`

Under a heading `## Requirements`, one row per requirement from step 1:

| Requirement | Status | Where | Proof |
|---|---|---|---|

Status is one of: `Not yet` · `Met` · `Met differently: <why>` · `Owner to do`. At kickoff every row
is `Not yet` or `Owner to do`; "Where" names the phase that will meet it. `make status` counts the
rows by status, and `make blockers` lists each `Owner to do`.

## Step 7: the Gates section of `docs/PLAN.md`

Under a heading `## Gates`, the ladder of [references/gates.md](references/gates.md), adjusted to
this project as that file says. A gate skill starts on its own only when this section names it as
the next gate.

## Acceptance

- [ ] `docs/PROBLEM.md` states each problem in six parts, names no technology, and marks every part
      sourced or `(guess)`
- [ ] Every requirement in the brief has a row in the plan's Requirements table and a phase that
      meets it, and its Gates section holds the ladder, a removed gate with its reason
- [ ] Phase 1 is a tracer bullet with a named proving command; no phase is a layer
- [ ] Every phase has tests or eval cases listed before its files, a dollar cost, the belief it
      tests, the signal that would kill it, and its kill criteria, a number and a date
- [ ] Each item of the cut order names the problem or use case it leaves unserved
- [ ] Deadlines are absolute dates; owner gates are marked
- [ ] No product code was written
- [ ] The two new documents carry their `type`, `make docs-index` was run, and `docs/log.md` has the
      kickoff's entry
