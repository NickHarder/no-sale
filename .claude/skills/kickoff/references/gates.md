# The gate ladder

`kickoff` copies this table into the "Gates" section of `docs/PLAN.md`, adjusted to the project.
Keep the ladder's order. Remove a gate only with a reason written next to it (for example, no
existing system to audit; or, for the `sketch-wireframes` row, no screen a person uses: an API, a
job, a library, or a project without `.claude/skills/sketch-wireframes`); rename an artifact if
the brief names it differently. Without the wireframe gate, the gates after it move up one.

Work proceeds as a ladder of gates. Each gate is driven by one skill and produces its artifact. The
next gate does not start until that is committed.

| Gate | Skill | Artifact |
|---|---|---|
| 0 | `kickoff` | `docs/PROBLEM.md` (the problem, for whom, said without the solution), `docs/PLAN.md` with this ladder adjusted to the project and its Requirements table |
| 1 | `audit-codebase` | `docs/AUDIT.md` (**hard gate**: no product code before it) |
| 2 | `define-personas` | `docs/USERS.md` |
| 3 | `sketch-wireframes` | `docs/WIREFRAMES.md` (the screens, each with its states and the use case it serves; a project with no screen drops this row, with the reason) |
| 4 | `plan-architecture` | `docs/ARCHITECTURE.md` |
| 5 | `define-key-metrics` | `docs/KEY_METRICS.md` |
| 6 | `write-evals`, then the build | The tracer bullet: one feature, end to end, with its test and its eval case, gate green |
| 7 and on | `write-evals`, then the build | Vertical slices, one at a time |
