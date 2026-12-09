---
name: interview-guide
description: Plans the talks with the people who have the project's problem and carries what they said into the bundle. It turns each guess of docs/PROBLEM.md and docs/USERS.md into questions about the past, writes the guide as docs/interviews/guide.md, writes the owner's notes of each talk as an interview under docs/interviews/ with its four captures (verbatims, workarounds, emotion, frequency), and replaces each guess an interview answers with a footnote to it. Use when the gate notes a guess or a docs/USERS.md that cites no interview, before a slice is put in front of a user, or when the owner brings notes from a talk.
metadata:
  version: "1.1.0"
---

# Plan the talks, and carry back what was said

Everything a project believes about its users is a hypothesis until someone who is not the builder
confirms it. The gate notes a part of `docs/PROBLEM.md` stated as heard with no source,
and a `docs/USERS.md` that cites no interview. This skill turns those guesses into questions, and the answers
into evidence. Only a person can hold the talk: the owner does, and the skill structures it.

The guide and each interview are concepts of the knowledge bundle. The `write-okf-concept` skill
has the rules for the frontmatter, the index and the log.

## 1. Read the guesses

Run `make gate-lint` and read the bundle check's `product` notes, then read `docs/PROBLEM.md` and, when it
exists, `docs/USERS.md`. List each part marked `(guess)` and each persona or use case field that
cites no interview. The riskiest guess comes first: the one the plan's tracer bullet bets on (its
**Belief tested**), then the root cause, then the workaround and its cost.

## 2. Write the guide, `docs/interviews/guide.md`

`type: Interview Guide`. For each guess, two or three questions about the past, never about the
future: past behavior is data, and future intent is a polite lie.

- Ask about the last time: "Walk me through the last time this happened."
- Dig for specifics: "What did you do right after?", "Who else was involved?", "How long did that
  take?" Vague answers mean the pain is vague too.
- Never pitch. The moment the idea is explained, people start being nice, and a compliment is the
  most expensive thing an interview can collect.

The questions that lie, and the ones to ask instead; a guide asks none of the first column:

| Lies to you | Gets you the truth |
|---|---|
| Would you use this? | Walk me through the last time you dealt with this. |
| Do you like it? | What did you do right after you saw the output? |
| How much would you pay? | What are you paying for today? What have you already tried? |
| Is this a problem for you? | How are you handling this now? What does that cost you? |
| What features do you want? | What would have to be true for you to stop using what you use today? |

Close the guide with who to talk to: the role and the setting of `PS-01`'s **Who**, at least three
people, none of them the owner or the builder.

**You act:** hold the talks, from the guide, and bring the notes (on your machine)

## 3. Write each talk as an interview, `docs/interviews/<date>-<who>.md`

`type: Interview`, one concept a talk, named for the date and a first name or a role
(`2026-11-01-ana.md`), with no other detail that names the person. From the owner's notes, word for
word where they wrote the words down, four sections:

1. **Verbatims.** Their exact words, as quotations, not a summary. The phrase they used becomes the
   headline, the onboarding copy and the test of whether the problem was understood.
2. **Workarounds.** What they do today: the spreadsheet, the group chat, the paper list. A
   workaround proves the pain is real and sets the bar to clear.
3. **Emotion.** Where their voice changed: frustration, embarrassment, fear of blame. It marks the
   part of the problem people would pay to make go away.
4. **Frequency.** How often, how long, how many. Daily and painful beats quarterly and annoying.

Write nothing the notes do not hold. A section the talk did not reach says so, in one line.

## 4. Carry the answers back

For each guess a talk answered, replace `(guess)` in `docs/PROBLEM.md`, or the unsourced field in
`docs/USERS.md`, with what was heard and a footnote to the interview (a source with an `id` and the
interview's `resource`). A quotation followed by that footnote, `"I chart from the car"[^ana]`, must
be in the interview word for word: the gate's `quotation` rule fails it otherwise. When a talk
contradicts a guess, the statement changes to what was heard, and the plan's Beliefs table says
what was believed before and what is believed now. A guess no talk answered stays a guess.

## Rules

- Talk about their life, not the idea. Facts about the past, not opinions about the future.
- The owner is not the user. What the owner believes about the user is a guess until a user says
  it.
- Never invent a quotation, a frequency or a workaround: a field the notes do not answer stays
  empty or stays a guess.

## Acceptance

- [ ] `docs/interviews/guide.md` carries `type: Interview Guide`, asks only about the past, and the
      gate notes no question that lies
- [ ] Each talk is one `type: Interview` concept with its four sections, from the owner's notes
- [ ] Each guess a talk answered is replaced with a footnote to the interview; each quotation is
      word for word
- [ ] `make docs-index` was run and `docs/log.md` has the entry
