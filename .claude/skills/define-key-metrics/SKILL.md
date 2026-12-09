---
name: define-key-metrics
description: Writes docs/KEY_METRICS.md, each key metric a section a skeptical executive could audit, with one north star, three to four drivers and two to three guardrails, each with a real data source. Use when docs/ARCHITECTURE.md exists and it is known what the system can measure.
context: fork
agent: gate
background: false
metadata:
  version: "4.0.0"
---

# Define key metrics

Produce `docs/KEY_METRICS.md`. Choosing metrics is a business exercise: a small set that proves the
promise made to the primary persona in `docs/USERS.md`.

`docs/KEY_METRICS.md` carries `type: Key Metrics`. Each metric is a section of it under a heading
that starts with its id: `### NS-01: <name>` for the north star, `### DR-01:`, `### DR-02:` and so
on for the drivers, `### GR-01:` and so on for the guardrails. The `write-okf-concept` skill has the
rules for the frontmatter, the index and the log.

## On its own

An agent may start this skill without asking when the Gates section of `docs/PLAN.md` names it as the next gate and
`docs/ARCHITECTURE.md` is committed, its inputs exist (where it would have to invent, it asks, as this
skill says), and the result is a draft under `docs/KEY_METRICS.md` that the owner's approval still governs. A second run, once its artifact exists, is the owner's to start: the hook before a skill
call asks. A skill the owner calls by name runs as before.

It runs in a sub-agent of its own (`context: fork`, the `gate` agent), which reads the committed
documents, writes the draft and returns a summary. Nothing of the conversation reaches it: what
the draft needs must be in the repository.

In quick mode (`docs/PLAN.md` carries a clock under its "Quick mode" heading), write the draft
in one pass to this minimum, and say in the summary what was left thin: One north star, three drivers, two guardrails, each concept under 80 words; the eval pass rate as the measurement of each, the north star naming on a `**Behavior:**` line what a user does that it stands in for.

## Where a metric sits in the trace

The id's capitals give a metric its role: `NS` the north star, `DR` a driver, `GR` a guardrail. Two
lines of its section, each opening with its bold label, say the rest. `make trace` prints the tree
they make, and the gate reads them:

| Line | Holds | Example |
|---|---|---|
| `**Supports:**` | On a driver or a guardrail: the north star's id | `**Supports:** NS-01` |
| `**Proves:**` | The use cases whose promise the metric proves | `**Proves:** UC-01, UC-03` |

There is one north star, and every driver and every guardrail supports it. An id that is defined
nowhere fails the gate, and so does a second north star. Eval cases name the metric they feed by the
same id (`metrics: [DR-01]`), which is how a verdict reaches the north star.

## The north star is a behavior

Done is not "it works and the tests pass": a person uses the product and keeps using it, a
behavior changed and a number moved. Choose it by asking "if we built nothing this quarter, what
number would we most regret not moving?". It counts what a user of `docs/PROBLEM.md` does, not what
the system does. Its section opens with `**Behavior:** <what a user does, that the number counts>`,
such as "the baker orders the next day's flour before closing the shop", then `**Baseline:** <the
value today> (<date>)` and `**Target:** <the value>`, all three written before the first line of
code. Until users run the product, the eval pass rate may stand in for it, and the behavior line
says what it stands in for.

## Metric card (every field mandatory)

The card is the metric's section. Its name follows the id in the heading.

- Name
- The promise it proves (the `docs/USERS.md` use case ids, on the `**Proves:**` line)
- Exact definition and formula
- Unit and aggregation window
- Data source, and where it is computed (a trace attribute, a metrics series, the eval runner's
  `evals/out/calls.jsonl`, one line a model call with its tokens, latency and dollars, a table)
- Leading or lagging (steer by a leading one this week, confirm by a lagging one), the target, and why
- What gaming it looks like, and the guardrail against that
- What decision changes when it moves

## Rubric

- One north star
- Three to four drivers
- Two to three guardrails
- No metric without a source that already exists: a table, a log, an eval result, a panel
- A reviewer could audit each one from the dashboard, not from a slide

State the unit and hold it. A rate over items and a rate over requests are different metrics: for k
items a request they are related by `1-(1-p)^k`, and a band written for one is wrong for the other by
an order of magnitude. Band the quantity you can act on.

## Sections of `docs/KEY_METRICS.md`

1. North star · 2. Drivers · 3. Guardrails: under each, the metric's section, `### <id>: <name>`
and its card · 4. Considered and rejected, with reasons (vanity counts such as
signups, page views and "AI interactions", uninstrumented satisfaction, token counts) · 5. Dashboard and alert mapping (which
panel and which alert carries each metric).

Under each metric's heading, keep a dated line with the current measured value once there is
one. A number comes from a measured run; never write a placeholder as if it were a result.

## A measured value is attested

The way a metric is measured is a concept of its own: `type: Attested Computation`, under
`docs/computations/`, with the exact query or command, how to run it, and the code that checks a
run. The metric's section links to it. A value goes into a metric only once `make attest` has
accepted exactly that value: `make attest C=<computation> CLAIMED=<value> P="..."
WRITE=docs/KEY_METRICS.md METRIC=<id>` writes the line itself, dated, with the parameters and the
link, under the metric's heading, in place of the one before, and stamps the document; the gate holds every `Measured <date>:` line to its link:

```markdown
Measured 2026-10-04: 1.0 over 2 cases ([the eval pass rate](/computations/eval-pass-rate.md),
`tier=core metric=NS-01`, attested).
```

A project with the eval suite ships one computation, the eval pass rate, which measures any metric
the eval cases feed. For a metric measured elsewhere (a trace attribute, a table, a dashboard), write
its computation and its attester first; the `write-okf-concept` skill has the contract. A metric with
neither an eval case nor a computation is a gap that `make trace` lists.

Then go back to `docs/USERS.md`: each use case names "the metric that proves it worked". Put the
metric's id there, and update that document's `generated`.

## Acceptance

- [ ] Every card is complete; the north star names its `**Behavior:**`, `**Baseline:**` and `**Target:**`
- [ ] The north star and the guardrails appear in a dashboard or an alert
- [ ] Use cases are referenced by id
- [ ] Every number is measured, with its date
- [ ] The document carries `type: Key Metrics`, `make docs-index` was run, and `docs/log.md` has
      its entry
- [ ] Each metric is a section of `docs/KEY_METRICS.md` under `### <id>: <name>`; each driver and
      each guardrail names the north star on its `**Supports:**` line
- [ ] `make trace` prints the north star with every driver and guardrail under it
- [ ] Every measured value was accepted by `make attest`, and its line links the computation
