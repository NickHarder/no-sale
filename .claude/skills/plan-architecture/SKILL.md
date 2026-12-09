---
name: plan-architecture
description: Writes docs/ARCHITECTURE.md from docs/AUDIT.md and docs/USERS.md, with a 500-word summary, trust boundaries, one request traced end to end, verification design, a deviation register, a traceability matrix and the tracer bullet. Use when the audit and persona gates have passed and before the build starts.
context: fork
agent: gate
background: false
metadata:
  version: "2.7.0"
---

# Plan the architecture

Produce `docs/ARCHITECTURE.md` from `docs/AUDIT.md`, `docs/USERS.md`, `docs/PLAN.md` and, where the
ladder has the wireframe gate, `docs/WIREFRAMES.md`. Every capability must resolve to a
`docs/USERS.md` use case, and every screen of `docs/WIREFRAMES.md` to a capability that serves it.
Use the decision block of `write-okf-concept` (`references/decision-block.md`) for each choice.

It is a concept of the knowledge bundle and carries `type: Architecture`. Link to the audit, the
users and the plan where the text depends on them. The `write-okf-concept` skill has the rules for
the frontmatter, the index and the log.

## On its own

An agent may start this skill without asking when the Gates section of `docs/PLAN.md` names it as the next gate and
`docs/USERS.md` is committed, its inputs exist (where it would have to invent, it asks, as this
skill says), and the result is a draft under `docs/ARCHITECTURE.md` that the owner's approval still governs. A second run, once its artifact exists, is the owner's to start: the hook before a skill
call asks. A skill the owner calls by name runs as before.

It runs in a sub-agent of its own (`context: fork`, the `gate` agent), which reads the committed
documents, writes the draft and returns a summary. Nothing of the conversation reaches it: what
the draft needs must be in the repository.

In quick mode (`docs/PLAN.md` carries a clock under its "Quick mode" heading), write the draft
in one pass to this minimum, and say in the summary what was left thin: The summary at the length the skill says. Trust boundaries as a list, one request traced, the tracer bullet; the matrix holds the tracer bullet's rows; the deviation register starts empty.

## Required sections

1. **Summary, about 500 words** (450 to 550): the key decisions, what drove them, the
   tradeoffs.
2. **Trust boundaries**, and who enforces each one.
3. **Data flow:** one request, end to end, naming each component it passes through, and the same
   flow as a Mermaid diagram in a ```mermaid block, with the trust boundaries as subgraphs. Where
   `docs/WIREFRAMES.md` exists, the request starts on a screen, named by its id (`SC-01`), and
   ends on the screen that shows its answer. Mermaid
   is code: it is diffed and reviewed like the text, GitHub and the editors draw it, the gate
   reads it as a code block, and the review dashboard draws it, a node that names an id (`UC-02`,
   `SEC-01`) linked to that item.
4. **Verification design** and its known blind spots.
5. **Failure behavior per dependency:** what the user sees when each one is down, slow or wrong.
6. **Speed against completeness:** the latency budget and what is dropped to meet it.
7. **Deviation register:** where this design departs from the brief or the plan. A table:
   `| Id | The brief said | Reality (evidence) | Substitute |`, with ids `DV-01`, `DV-02` and so on.
8. **Traceability matrix:** use case → screen → capability → data → audit finding → eval category →
   metric, each named by id (`UC-02`, `SC-01`, `SEC-01`, `DR-01`); the screen column exists where
   `docs/WIREFRAMES.md` does, and the metric column takes ids once `docs/KEY_METRICS.md` exists. The gate fails on an id that is defined nowhere, so the matrix cannot drift from the
   documents it draws on. `make trace` prints the chain from the north star down.
9. **Tracer bullet:** the one feature that will be built first, the layers it crosses, and the command
   that proves it works end to end. Then the order of the vertical slices that follow.
10. **Cut order:** what is removed first if time runs short, and what is never cut.
11. **Not built:** what was designed but left out, and why.

Quick mode may trim a section; the acceptance list below names what the full draft holds.

## Locked decisions

The decisions the owner locked are in `docs/PLAN.md`. Restate them here with their evidence. Do not
reopen one unless the evidence has changed; if it has, say what changed and ask the owner.

## Build order

The architecture is a claim until one feature has gone through all of it. Section 9 is that test:
choose a feature thin enough to finish quickly and wide enough to touch every layer. Anything it proves
wrong goes into the deviation register before the next slice starts. No horizontal work (a complete
data layer, a full API surface, a shared abstraction) is planned ahead of the slice that needs it.

## Acceptance

- [ ] The summary is 450 to 550 words: the gate notes it when it is not
- [ ] Every capability row cites a `docs/USERS.md` use case id
- [ ] The deviation register is present, with evidence for each row
- [ ] The tracer bullet names its feature, its layers and its proving command
- [ ] The cut order is stated
- [ ] The document carries `type: Architecture`, `make docs-index` was run, and `docs/log.md` has
      its entry
