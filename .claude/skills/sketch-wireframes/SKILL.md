---
name: sketch-wireframes
description: Writes docs/WIREFRAMES.md, the screens a person uses, each a low-fidelity drawing in text with its elements numbered, its four states and the use case it serves, the flow between screens as a Mermaid diagram, and the UX rules the build keeps. Use when producing or updating the wireframe gate, after the personas and before the architecture, in a project with screens.
context: fork
agent: gate
background: false
metadata:
  version: "1.1.0"
---

# Sketch the wireframes

Produce `docs/WIREFRAMES.md`. It is a concept of the knowledge bundle and carries
`type: Wireframes`. The `write-okf-concept` skill has the rules for the frontmatter, the index and
the log.

Read `docs/PROBLEM.md`, `docs/USERS.md` and `docs/PLAN.md` first. A screen exists to serve a
moment and a use case of `docs/USERS.md`; one that serves none is cut. The look is the owner's:
this skill drafts a layout, the owner judges it on the review page (or in the pull request), and `apply-review` carries
the verdicts back. A drawing has to decide things `docs/USERS.md` does not say (an order, a
default, a wording): decide, mark each such call `(guess)` where it is made, list it under "Open
to the owner", and name the list in the summary. What `docs/USERS.md` does say is never changed.

Every screen sits under a heading that starts with its id: `### SC-01: <name>`. The heading is
what defines the id. The flow names screens by it, the architecture's traceability matrix cites it,
an eval case may guard a screen's state by it (`guards: [SC-02]`), and the gate fails on an id that
is defined nowhere or by two headings.

## Low fidelity, on purpose

A wireframe here is a drawing in text inside a fenced code block: boxes, lines, and each element's
number in brackets. It renders on GitHub, in an editor, on the review page and in a terminal, with
no tool, and it is diffed and reviewed like the prose. It shows what is on the screen and where,
not colors or type: those belong to the build, and the look to the owner. No HTML, no image.

```
+--------------------------------------------------+
| [1] Today's list                    [2] Search   |
+--------------------------------------------------+
| [3] Case 4411   waiting 12 min      [4] Open ->  |
| [3] Case 4412   waiting  4 min      [4] Open ->  |
|                                                  |
| [5] 2 cases need a second look                   |
+--------------------------------------------------+
```

## On its own

An agent may start this skill without asking when the Gates section of `docs/PLAN.md` names it as the next gate and
`docs/USERS.md` is committed, its inputs exist (where it would have to invent, it says so, as this
skill says), and the result is a draft under `docs/WIREFRAMES.md` that the owner's
approval still governs. A second run, once its artifact exists, is the owner's to start: the hook
before a skill call asks. A skill the owner calls by name runs as before.

It runs in a sub-agent of its own (`context: fork`, the `gate` agent), which reads the committed
documents, writes the draft and returns a summary. Nothing of the conversation reaches it: what
the draft needs must be in the repository.

In quick mode (`docs/PLAN.md` carries a clock under its "Quick mode" heading), write the draft
in one pass to this minimum, and say in the summary what was left thin: One screen, the tracer bullet's, its elements numbered and its four states a line each; a flow of two nodes; the constraints and the UX rules a line each.

A project with no screen a person uses has no wireframe gate: `kickoff` removes its row from
the Gates section of `docs/PLAN.md` with that reason written next to it.

## Screen template

For each screen (ids `SC-01`, `SC-02`, …), under its heading:

- `**Serves:** UC-01` on a line of its own, then the moment it serves, named as `docs/USERS.md`
  names it, the persona who sees it (`P-01`) and, when that is someone else, the one who acts
- `**Entry:**` how they get there: the screen before (`SC-01`), a link, a notification, the start
- The wireframe, a fenced block, every element numbered `[1]`, `[2]`, …
- One line an element: `[1]` what it shows, where that comes from (a field, a table, a call,
  the model), and what happens when it is acted on
- The four states, a line each: `**Empty:**` (nothing to show yet), `**Loading:**` (what the
  latency ceiling of `docs/USERS.md` allows the user to see while they wait), `**Error:**` (what a
  dependency down, slow or wrong looks like, in the words the user reads), `**Refused:**` (what
  the anti-persona sees)
- `**Never here:**` what `docs/USERS.md` says this persona must never be shown

## Sections of `docs/WIREFRAMES.md`

1. **Design constraints**, each cited by id from `docs/USERS.md`: the devices and the setting,
   the interruptions, the latency ceiling, what each persona must never be shown, the trust
   posture (how an unsourced answer is marked on screen).
2. **Screens**, one section each, as the template above.
3. **The flow**: one Mermaid flowchart in a ```mermaid block whose node ids are the screen ids
   (`SC_01["SC-01: Today's list"]`), an arrow for each way from one screen to the next. The
   review dashboard draws it and links a node that names an id to its screen.
4. **UX rules the build keeps**: the accessibility floor (every action reachable by keyboard,
   contrast and text size a tired reader manages), the voice of the copy (plain words, the users'
   own terms from the interviews where there are any, else the words of `docs/PROBLEM.md`), how
   an error is worded (what happened, what to do next).
5. **Considered and cut**: layouts tried and dropped, each with the reason.
6. **Traceability**: a table, screen → use case → persona → moment, every cell an id or the
   moment's name.
7. **Open to the owner**: the creative calls the draft took, listed one a line, so the review
   page shows them as items to judge.

Quick mode may trim a section; every screen keeps its seven labels.

## Acceptance

- [ ] Every screen has every field, its four states, and a `**Serves:**` line naming a use case
      that `docs/USERS.md` defines
- [ ] Every element of a drawing is numbered and has its line
- [ ] Every node of the flow is a screen id, with the screen's name after it or not
- [ ] The cut list has reasons, and "Open to the owner" lists every creative call taken
- [ ] The document carries `type: Wireframes`, `make docs-index` was run, and `docs/log.md` has its
      entry
