---
name: plan
description: Turn an idea into intent.md and spec.md before any code, stopping at the human gate. Use when asked to plan, scope or design a change bigger than one obvious edit.
---

# Plan a change: intent, then spec, then stop

The AI-SDLC hands work between stages through committed files, not chat
([AI-SDLC.md](https://github.com/ofri-peretz/interlace/blob/main/docs/ai-sdlc/AI-SDLC.md)). This skill
writes the first two. A one-line fix needs neither: say so and skip this skill.

## 1. Grill

Run the `grilling` skill until its frontier is empty. Look facts up yourself; put only decisions to the
user. If a term is fuzzy or conflicts with `GLOSSARY.md`, run `domain-modeling` and fix the glossary first.

## 2. Write `intent.md`

At `.sdlc/intents/<slug>/intent.md`, under one page:

- **Problem**: who is hurt today, and the evidence (a link, a number, a failing command).
- **Outcome**: what is true when this is done, stated so a command can check it.
- **Out of scope**: what this will not do.
- **Domain terms**: the glossary terms it uses; add any new one to `GLOSSARY.md` now.

## 3. Write `spec.md` beside it

- **Design**: the smallest shape that works, and the alternative rejected, in one line each.
- **Steps**: numbered. Each one names the files it touches and **the command whose output proves it
  done**, and that command fails before the step.
- **Checks**: the test or gate that would catch a regression, proven red on today's code.
- **Open decisions**: each with the default you would take.

If a decision is hard to reverse, surprising and a real trade-off, record it as an ADR
(`domain-modeling` has the format).

## 4. Stop at the gate

Open a PR with the two files and stop. A human accepts the spec (the `spec-accepted` label) before
any build starts. The agent that wrote the spec does not accept it.
