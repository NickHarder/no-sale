---
name: write-evals
description: Builds or extends the evaluation suite in evals/ as YAML cases, planned from the north star down through its drivers and guardrails, each case naming the boundary, invariant or regression it guards, the use case or finding it protects and the key metric it feeds, with a core tier that blocks every push and merge. Use when creating or extending evals, when a new vertical slice needs its case, or when a reported bug must become a regression case.
context: fork
agent: gate
background: false
metadata:
  version: "3.0.0"
---

# Write the evaluation suite

A suite of happy paths is not an eval suite. Every case names the failure it guards against.

Write the case before the code it tests, run it, and watch it fail. The tracer bullet gets the first
case; each vertical slice after it adds at least one. Take inputs from `docs/interviews/` first, the
incomplete, contradictory and off-topic ones too, and describe a wrong answer before a right one.

## On its own

An agent may start this skill without asking when the Gates section of `docs/PLAN.md` names it as the next gate and
`docs/KEY_METRICS.md` is committed, or the slice or bug the cases guard is named in its arguments, its inputs exist (where it would have to invent, it asks, as this
skill says), and the result is a draft under `evals/` that the owner's approval still governs. A skill the owner calls by name runs as before.

It runs in a sub-agent of its own (`context: fork`, the `gate` agent), which reads the committed
documents, writes the cases, runs them in replay and returns a summary. Nothing of the conversation
reaches it but the skill's arguments: name the slice there (its use case and what it adds), or the
bug (what was done, what came back, what should have). It runs again for each slice and each bug,
so the hook before a skill call does not ask. The build, the tracer bullet or the slice the cases
guard, happens in the conversation after it returns, from the red cases it names. The recording
step stays behind the owner's yes: it is paid.

In quick mode (`docs/PLAN.md` carries a clock under its "Quick mode" heading), write the cases
in one pass to this minimum, and say in the summary what was left thin: One core case for the tracer bullet, guarding its use case and feeding the north star. A recording when the provider is wired, with the owner's yes; a hand-written one otherwise, named as a stand-in.

## Plan the suite from the north star down

The suite exists to show that the key metrics hold. Read `docs/KEY_METRICS.md`, every metric's
section, before writing a case, and plan from the top:

1. **The north star** (`NS-01`). Which cases, passing, are the evidence that it holds? Put them in
   the core tier: a change that breaks the north star then never leaves the machine.
2. **Each driver** (`DR-nn`). The cases for what moves it, at every difficulty.
3. **Each guardrail** (`GR-nn`). Its card says what gaming the north star looks like. Write the
   `boundary` case at the edge of that, and a `regression` case for each time it has happened.
4. **Each use case** in `docs/USERS.md` (`UC-nn`), and each finding in `docs/AUDIT.md` that a case
   can guard.

Every case then says two things about itself: `guards`, the use cases or findings it protects, and
`metrics`, the key metrics its verdict feeds. `make trace` prints the chain from the north star down
to the cases and their last verdicts, and lists each gap. An id that is defined nowhere fails the
gate, so a case cannot point at a use case or a metric that does not exist.

## Case YAML schema

One file per case, under `evals/cases/<category>/`:

```yaml
id: G-01
category: grounding
type: invariant               # boundary | invariant | regression
tier: core                    # core | scenario (default); core cases all must pass on every commit
difficulty: straightforward   # straightforward | ambiguous | edge_case
statement: Every figure in the answer is quoted from the source.
failure_mode: The system rounds or invents a number.
harm: high                    # low | medium (default) | high: what the failure costs the user
input:                        # handed to the system under test as it is
  prompt: What was the March invoice total?
expect:
  contains: ["1,284.50"]
  must_not_contain: ["1,285"]
  refuses: false
  min_length: 1               # vacuity guard: an empty answer must not pass
history:                      # required whenever a core expectation changes
  - {date: 2026-01-15, reason: "tightened after the empty-answer finding", ref: R-06}
guards: [UC-02]               # the use cases, findings or screens this case protects (SC-02 for a screen's state)
metrics: [NS-01, DR-02]       # the key metrics this case's verdict feeds
```

The loader rejects a field it does not know, so a typo cannot silently disable a check. The summary
weighs each verdict by `harm`; the core threshold is the owner's, set from the failure modes.

## Rules

- **Types.** `boundary`: an input at the edge of what the system accepts or may answer. `invariant`:
  something that must hold for every answer. `regression`: a bug that happened, pinned so it cannot
  return.
- **Core tier.** A core case is never marked as a known failure and must be checkable from recordings.
  Never change an expected output to make a case pass. A core expectation changes only with a `history`
  entry in the same change, so a reviewer sees the reason next to the diff; `scripts/check_weakening.py`
  (the gate's lint group, CI on a pull request) is red on one without it.
- **Deterministic scorers decide the gate.** A model judge may be reported next to the results; it
  never blocks or passes anything unless the owner asks for that and it has been calibrated against a
  person's labels.
- **Recordings make the gate free.** Model calls are recorded once and replayed (`--mode replay`), so
  the gate costs nothing and needs no network. Recording costs money: `make evals-record` prints the
  estimate (the cases, the model, the tokens, and the dollars once `evals/thresholds.yaml` names the
  price) and sends nothing; with the owner's yes, `make evals-record CONFIRM=1` records.
- **Every reported bug becomes a case.** Write the `regression` case, confirm it is red, fix the bug,
  confirm it is green.
- **Coverage.** Each category in the plan has cases of every `type`; the summary's coverage matrix
  (category by difficulty) names the empty cells to write next.
- **The trace has floors.** What the trace does not reach yet is a gap. The gate only notes a gap
  until its floor is on, under `trace:` in `evals/thresholds.yaml`. Turn a floor on in the change
  that earns it, with the cases that close its gaps; `evals/thresholds.yaml` says when one may be
  turned off:

  The six floors stand under `trace:` in `evals/thresholds.yaml`, each with what it requires
  in the comment beside it; that file is where they are named, and the check and the runner
  read it.

## What the runner produces

`results.json`, `summary.md` and `junit.xml`, each headed by a versions block: the kit version, every
skill's version, and the name, version and content hash of every prompt the cases used. A result
without its prompt version is not a result. The summary opens with the pass rate by metric, the
north star first, and every case in the results carries its `guards` and its `metrics`. The runner exits non-zero when a threshold in
`evals/thresholds.yaml` fails or when a case regresses against `evals/baseline.json`; a change in
wording alone is never a regression.

## Acceptance

- [ ] Every case has `type` and `failure_mode`; every changed core expectation has a `history` entry
- [ ] The core tier passes in replay, in the pre-push gate and in CI
- [ ] `evals/baseline.json` is committed and compared on every run
- [ ] Every case names what it guards and the metric it feeds; the north star has a core case, and
      each guardrail a `boundary` or a `regression` case
- [ ] The results name the prompt versions they were produced with
