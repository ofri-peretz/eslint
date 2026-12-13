# How we measure

Moved from the root README so the README stays a quick start. Every number the README and the docs site claim is defined here.

## How we measure quality (FP / FN / TP / TN)

Every finding is one of four things, and we track all four — per rule, per CWE, per OSS repo:

|                 | **Code IS vulnerable** | **Code is clean**      |
| :-------------- | :--------------------- | :--------------------- |
| **Rule fires**  | **TP** — signal        | **FP** — noise         |
| **Rule silent** | **FN** — miss          | **TN** — correct quiet |

- **Precision** = TP / (TP + FP) — of what we flag, how much is real?
- **Recall** = TP / (TP + FN) — of what we should flag, how much did we catch?
- **F1** — the harmonic mean, so neither can be gamed alone.

**Signal over noise.** A rule that fires two thousand times to be right four hundred of
them does not make a codebase safer — it teaches the team to skip the category, and an
ignored tool has zero recall regardless of what it detects.

This is a constraint we hold against ourselves. `no-unsafe-regex-construction` has a real
~300-file recall gap: competitors catch `new RegExp(userSuppliedName)` and we do not. We
built the fix and measured it before shipping — findings went **29 → 2,243** on the same
corpus, and a hand-read of the new ones put precision at **~25%**. We reverted it, and
[documented the gap](../BENCHMARK-RESULTS.md) rather than closing it badly.

### The words we use, in plain terms

Every number below depends on these, so they are defined once here rather than
assumed.

**Severity — what ESLint does when a rule fires.** You set it per rule in your
config, and our presets set it for you:

| Severity         | In your config                            | What happens                                                                                         |
| :--------------- | :---------------------------------------- | :--------------------------------------------------------------------------------------------------- |
| **`error`**      | `'error'` or `2`                          | Reported as an error and **`eslint` exits non-zero — your build fails.**                             |
| **`warn`**       | `'warn'` or `1`                           | Reported, but the exit code stays 0. Your build passes; you see it and decide.                       |
| **off / opt-in** | `'off'`, `0`, or simply not in the preset | The rule does not run at all. Ours are still shipped and documented — you turn them on deliberately. |

That is why a severity is a promise: `error` interrupts you and `warn` does not.

**The four outcomes.** Every finding is one of these, and the pair of words for
the two that matter:

- **TP** (true positive) — the rule fired and the code really was vulnerable. Signal.
- **FP** (false positive) — the rule fired and the code was fine. Noise.
- **FN** (false negative) — the code was vulnerable and the rule stayed quiet. A miss.
- **TN** — the code was fine and the rule stayed quiet. Correct silence.

**Precision** = TP / (TP + FP). _Of the findings you are shown, what share are
real?_ This is the number that decides whether you keep the tool on. **Recall** =
TP / (TP + FN) — _of the real problems, what share did we catch?_ You cannot
maximise both, which is the tradeoff section below.

**`n` — the sample size.** How many individual findings we pulled out of real
repositories and read one at a time, labelling each TP, FP, or _undecidable_. `n
= 20` means twenty findings judged by hand. It matters because a percentage from
a small `n` is mostly luck: at `n = 4`, reclassifying one finding moves precision
by 25 points.

**Sampled precision vs fixture precision.** _Fixture_ precision is measured on
test files we wrote — it is a regression gate and says nothing about your code.
_Sampled_ precision is measured on open-source repositories we did not write.
Only the second one predicts your afternoon, and it is the only one the bars below
use.

### The severity contract — what each tier promises

Nobody in this space publishes a precision bar, so we set ours and publish where we
sit against it. A severity is a **promise about your triage time**, and it is the
only part of a lint finding a consumer plans around:

| Tier                         | Promise to you                                           | Bar                                      |
| :--------------------------- | :------------------------------------------------------- | :--------------------------------------- |
| **`error`** in `recommended` | Act on every one. Failing a build on this is reasonable. | **≤ 5%** effective false positives       |
| **`warn`** in `recommended`  | Fix these, but not today. Same accuracy, lower urgency.  | **≤ 5%** effective false positives       |
| **Off by default** (opt-in)  | A paranoid sweep. You asked for it; expect to triage.    | No floor — **but the rate is published** |
| **The preset, as a whole**   | What you actually install.                               | **≤ 5%** across every rule it enables    |

**Severity signals urgency, not confidence.** `warn` used to carry a lower
accuracy bar here — 70%, i.e. three wrong findings in ten. That was incoherent:
a noisy `warn` costs a reader exactly as much attention as a noisy `error`, and
the only difference is whether the build also fails. Anything we switch on for
you meets the same bar; the tier tells you how soon to care.

**And the bar that matters is the preset's, not the rule's.** You install a
config, not a rule. Twenty rules each sitting at a defensible 5% do not compose
into a 5% experience, so the aggregate carries its own budget.

#### Why 5%, and why "effective"

The number is not ours. Google admits an analyzer into code review only while
its effective false-positive rate stays under 10%, and its actual fleet average
runs just under 5% — measured across the largest continuously-linted codebase
anyone has published on. Above roughly 10%, developers stop reading a tool, then
switch it off. We take the fleet average rather than the ceiling because we are
asking you to enable a preset you did not tune.

**Effective** is the load-bearing word, also Google's. A finding counts against
us when it is wrong — _and_ when it is right but you would not act on it: the
message did not explain itself, or the issue was too trivial to be worth the
interruption. A correct finding nobody understands costs a reader exactly what a
wrong one costs. That makes message quality a precision property, not polish.

Three rules follow from that, and they bind us more than they bind anyone else:

1. **A rule may not ship at a tier it has not been measured against.** Unmeasured
   means opt-in, however good it looks on our fixtures.
2. **The sample is for that rule specifically**, on code we did not write, each
   finding labelled TP / FP / undecidable with a reason
   ([protocol](../BENCHMARK-CRITERIA.md#a2-precision--three-tiers-never-conflated)).
   A rule's precision measured inside a mixed sample of four rules is not that rule's
   precision.
3. **A rule that misses its bar is a defect, and gets fixed.** Demotion is the
   stopgap that protects you today — `no-unsafe-deserialization` went `error` → `warn`
   on 2026-05-09 at 76% Wild hits, locked by a test so it cannot quietly return — but a
   demoted rule is an open defect, not a resolved one. Shipping below the bar of the
   tier you sit at is not an accepted state here; see
   [the open list](../BENCHMARK-RESULTS.md) and the scoreboard below.

#### Reachability is how the bar gets met

A 5% bar is not reached by tuning thresholds. It is reached by changing what a
rule is willing to assert.

**Reachability** — can attacker-controlled input actually arrive at this
expression — is the lever the commercial tools pulled to cut alert volume by a
reported 92–95%, and it is the difference between the two contracts a rule can
have:

| Contract                     | Behaviour                         | Result                             |
| :--------------------------- | :-------------------------------- | :--------------------------------- |
| _Report unless proven safe_  | the final branch returns "report" | every unprovable case is a finding |
| _Report only when reachable_ | the final branch returns "quiet"  | an unprovable case is silence      |

The first is not a stricter version of the second — it is a different product.
`detect-object-injection` ships the first contract and produces **14,696**
findings across our 20-repository corpus at 0 confirmed true positives in the
sample. No threshold fixes that; only the contract does.

So: **anything enabled by default asserts reachability.** A rule that cannot
resolve a path from an untrusted source to the sink stays quiet by default, and
the paranoid sweep — report on shape alone — remains available opt-in, with its
rate published. This is what our taint analysis already approximates; the change
is making it the precondition rather than the tiebreak.

#### When a rule is too rare to score — the census criterion

A ratio needs findings to compute. `detect-non-literal-fs-filename` produces
**one** finding across 3.04M lines of mature open-source code, and that finding
is real. There is no sample size at which that becomes 70% — at `n = 1` the
defensible lower bound is 20.7%, and the bar needs `n ≥ 9`. A rule can be
correct and still be unscoreable.

So a rule whose whole output on the corpus is smaller than the `n` its tier
requires is scored a different way, and it is a **stricter** test, not a waiver:

|                | ratio criterion         | census criterion                 |
| :------------- | :---------------------- | :------------------------------- |
| Applies when   | findings ≥ required `n` | findings < required `n`          |
| What is judged | a stratified **sample** | **every finding**, no sampling   |
| Passing        | the tier's percentage   | **zero false positives**         |
| Published      | the rate and its `n`    | the finding count and the labels |

Sampling lets a rule hide its worst findings behind the ones you happened to
draw. A census cannot: one false positive anywhere in the output fails it. That
is why this is not the easy road — `detect-non-literal-fs-filename` needed three
rounds of fixes to get from 37 findings to 1, and any of the 36 removed would
have failed it.

**A rule may not choose which criterion it is judged by.** The finding count
decides, and the count is published beside the verdict.

#### How big a sample the bar actually needs

A percentage from 20 findings is not evidence for a 95% claim. If you read 20
findings and all 20 are real, the true rate could still be 85% and you got a good
draw. So the bars carry a required `n`, derived from the **Wilson score interval** —
the standard statistical answer to _"given what we saw, what is the worst the true
rate plausibly is?"_, at 95% confidence. That worst case is the number we hold
ourselves to, not the raw percentage.

With a **perfect** sample — every finding a true positive:

| Sample size          |  n=20 |  n=50 |  **n=73** | n=100 |
| :------------------- | ----: | ----: | --------: | ----: |
| Defensible precision | 83.9% | 92.9% | **95.1%** | 96.3% |

So the `error` bar needs **n ≥ 73 with zero false positives**, or n ≥ 150 with one.
`n ≥ 20` — §A2's minimum — is enough to _publish a rate_, never enough to _clear the
`error` bar_. We got this wrong when the contract was first written and are saying so
rather than quietly restating it.

### What these bars cost — the tradeoffs

Every one of these choices buys something and spends something. In order of how much
it will annoy you:

**A 95% `error` bar means very few rules will ever be `error`.** Most real security
coverage therefore lives at `warn` or behind an opt-in preset, and a team that wants
breadth has to go and enable it. We think a small trustworthy `error` set beats a
large one you learn to skip — but if your threat model wants maximum coverage at any
noise level, our defaults are the wrong shape for you and `strict` is one line away.

**Raising precision costs recall, and we have paid it.** A precision sweep in this
repo took false positives 10 → 3 while false negatives went 18 → 34. We shipped a
recall fix for `no-unsafe-regex-construction` that took findings 29 → 2,243 at ~25%
precision and **reverted it**, documenting the gap instead. A high bar systematically
biases us toward missing things. That is a deliberate trade, not an oversight, and the
misses are published alongside the wins.

**A 5% bar cuts against recall, and we measure the cut.** Buying precision by
going quiet is the mirror failure, and we have committed it: one sweep took false
positives from 10 to 3 while false negatives went from 18 to 34, and the
precision number alone read as progress. So precision is never reported without
**Youden's J** — sensitivity + specificity − 1 — the OWASP Benchmark's headline
score, which a tool cannot raise by reporting more OR by reporting less. It is
the guard against optimising the number we happen to be looking at.

**Opt-in rules have no floor, and some are genuinely noisy.** `detect-object-injection`
measured 0/13 on real code. It stays exported because a team hunting prototype
pollution specifically may want it — but "no floor" means what it says, and turning on
every rule will hand you our worst numbers.

**Measurement is the bottleneck, not analysis.** 73 hand-labelled findings per
`error`-tier rule, across 121 rules, is thousands of judgements. That is why 117 rules
are unscored, and why they get measured in descending order of how loud they are on
real code rather than in the order we find them interesting. Expect this scoreboard to
fill in slowly.

**We label our own findings.** The person deciding TP or FP wrote the rule, which is a
real bias. The mitigation is that every label ships with its reason and its file and
line, so you can disagree with any single one and recompute
([the labelled samples](../benchmarks/suites/ilb-real-source/SAMPLED-FP-2026-08-17.md)).
It is not independent review, and we do not call it that.

### Where we actually sit, 2026-08-17

Honest status, because a published bar with no scoreboard is marketing:

| Rule                             | Ships at | Sampled precision                        | Meets bar                  |
| :------------------------------- | :------- | :--------------------------------------- | :------------------------- |
| `no-redos-vulnerable-regex`      | `error`  | ≥4/22 TP, 18 unclassified                | **unscored**               |
| `detect-non-literal-fs-filename` | `warn`   | **1/1 — census, all 1 finding labelled** | **yes** (census criterion) |
| `detect-object-injection`        | opt-in   | 0/13                                     | n/a (opt-in)               |
| `detect-non-literal-regexp`      | opt-in   | 3/10                                     | n/a (opt-in)               |
| **the other 117 rules**          | various  | **not yet measured**                     | **unscored**               |

That table is the current state of a programme, not a boast. Four rules have been
through per-rule measurement on real code; 117 have not. The ReDoS row says
_unscored_ rather than a percentage because the generic timing sweep that produced
it can **confirm** a slow pattern and cannot **prove** a fast one — two patterns it
called flat were 167 ms and 956 ms under a crafted input. A method that only errs
one way does not get to report a precision figure.

**Every row above that sits below its tier's bar is an open defect with an owner.**
`detect-non-literal-fs-filename` ships at `warn` against a 70% bar and has no
qualifying measurement; `no-redos-vulnerable-regex` ships at `error` unscored. Neither
is an accepted state. The work is: raise the sample to the size the tier needs, fix
what the sample exposes, re-measure, and demote in the meantime if the gap is wide.
Rules below their bar block new rule work — we would rather have ten rules that hold
their promise than a hundred that do not.

**Why publish this at all.** Because the alternative is the industry norm: ship 121
rules at `error`, publish an F1 from your own fixtures, and let the user discover the
noise. Our corpus F1 is 100% and our measured real-code precision is 28.6% — those
are both true, and only one of them predicts your afternoon.

### The same corpus, six plugins, one command

Every community ESLint security plugin, scored on identical labelled fixtures from
`benchmarks/corpus/` — **our own CWE corpus, not NIST Juliet**; the suite that scores it was
[renamed for exactly that reason](../CLAIMS.md):

| Plugin                       |     TP |    FP |    FN |       F1 |
| :--------------------------- | -----: | ----: | ----: | -------: |
| **Interlace**                | **69** | **0** | **0** | **100%** |
| eslint-plugin-sonarjs        |     27 |     9 |    42 |    51.4% |
| eslint-plugin-security       |     10 |     7 |    59 |    23.3% |
| @microsoft/eslint-plugin-sdl |      6 |     2 |    63 |    15.6% |
| eslint-plugin-no-unsanitized |      4 |     1 |    65 |    10.8% |
| eslint-plugin-security-node  |      4 |     3 |    65 |    10.5% |

Read that with the caveat attached: **the fixtures are ours**, so a perfect score there is
a regression gate wearing a benchmark's clothes. The number that survives contact with code
we did not write is the away-turf one — **51/51 live cases on `eslint-plugin-security`'s own
RuleTester suite**, which they wrote to define their own true positives.

And on 20 open-source projects (21,146 files, 3.04M LOC), sampled and hand-labelled on both
sides, `recommended` vs `recommended`:

|                                  | Interlace | eslint-plugin-security |
| :------------------------------- | --------: | ---------------------: |
| Findings                         |     1,059 |                 22,530 |
| Findings per 1,000 LOC           |   **0.3** |                    7.4 |
| Measured precision (n=24/side)   | **28.6%** |                  13.0% |
| Findings you read per real issue |   **3.5** |                    7.7 |

**28.6% is not a good number and we are not going to dress it up.** Roughly two in
three of our findings on real code are wrong. It beats the incumbent by 2.2× and that
is the only claim it supports.

It replaces a **67%** we published on 2026-08-14. That figure was not falsified —
the sample was. §A2 requires stratifying across the top 5 rules by volume, and the
older sample did not, so it under-weighted exactly the rules that produce most of the
output. Re-sampled correctly, the number fell. The measurement got better; the plugins
did not get worse.

The noise is **concentrated, not diffuse**, which is the actionable part:
`no-unlimited-resource-allocation` scored 0 TP / 5 FP and is the loudest rule in
`recommended`; `no-toctou-vulnerability` scored 0 TP / 4 FP and never names the _check_
its reported _use_ races. Two rules, most of the noise. Every finding is labelled with
its reason in
[SAMPLED-FP-2026-08-17.md](../benchmarks/suites/ilb-real-source/SAMPLED-FP-2026-08-17.md),
including the ones that embarrass us.

### What this is not

- **Not SAST.** No inter-procedural dataflow, no cross-file taint, no build integration, no
  SBOM, no secret-history scanning. That is a different product at a different price.
- **75 CWEs**, of roughly 900 — the ones an AST can see.
- **"Quieter" is measured against `eslint-plugin-security`.** Against a narrow
  single-purpose plugin such as `eslint-plugin-no-unsanitized` we report _more_, and we say so.

[Full results](../BENCHMARK-RESULTS.md) · [Criteria](../BENCHMARK-CRITERIA.md) · [Methodology and exact rule lists](../BENCHMARK-METHODOLOGY.md) · [Raw data](../benchmarks/results/published/benchmark-2026-08-14.json)

That is what [**CLAIMS.md**](../CLAIMS.md) is for: every marketing claim in this repo
maps to the evidence file that produced it, carries a verification date, goes
**stale after 90 days**, and is withdrawn in public when it doesn't hold.
`npm run audit:claims` fails the build if a withdrawn claim reappears anywhere.

## Benchmark setup

### Who we compare against

Named, versioned, and linked — so you can check we did not pick a weak opponent:

[`eslint-plugin-security`](https://www.npmjs.com/package/eslint-plugin-security) ·
[`eslint-plugin-sonarjs`](https://www.npmjs.com/package/eslint-plugin-sonarjs) ·
[`@microsoft/eslint-plugin-sdl`](https://www.npmjs.com/package/@microsoft/eslint-plugin-sdl) ·
[`eslint-plugin-no-unsanitized`](https://www.npmjs.com/package/eslint-plugin-no-unsanitized) ·
[`eslint-plugin-security-node`](https://www.npmjs.com/package/eslint-plugin-security-node) ·
[`eslint-plugin-no-secrets`](https://www.npmjs.com/package/eslint-plugin-no-secrets) ·
[`eslint-plugin-regexp`](https://www.npmjs.com/package/eslint-plugin-regexp) ·
[`eslint-plugin-import`](https://www.npmjs.com/package/eslint-plugin-import)

### How we benchmark the benchmark

- **Scope**: only our **SDK-agnostic** plugins — `secure-coding`, `node-security`, `browser-security`, `import-next`. Framework-bound plugins (pg, jwt, nestjs-security…) have no comparable competitor; an uncontested win there tells you nothing.
- **Corpus**: two real repos — [nestjs](https://github.com/nestjs/nest) (Node) and [shadcn-ui](https://github.com/shadcn-ui/ui) (frontend), shallow-cloned at a recorded commit SHA.
- **Same file set**: every stack lints an identical glob, and parity is _asserted_ — a run where the stacks saw different files is refused, not published.
- **Median of N** after a discarded warmup, with min–max spread recorded so a noisy machine is visible rather than hidden.
- **Failures are recorded, never dropped.** A crash cannot be timed as a fast run; a stack that processed 0 files fails the gate instead of rendering an impossibly fast bar.
- **oxlint built-ins** run a different rule scope (no secrets, injection, or CSP analysis). Shown for context and excluded from "fastest" highlighting — a different job, not a peer.

Every number is regenerated by
[`weekly-benchmark.yml`](../.github/workflows/weekly-benchmark.yml) (Mondays,
09:00 UTC) on public runners, stored append-only, and published as the badges
above. Reproduce locally: `npm run ilb:headline -- --repo=nestjs --repeat=5`.

## ESLint version policy

**Why the floor is 8.40 and not 8.0:** releases before 8.40 predate
`context.sourceCode` / `context.filename`, which this repo reads at 333 call sites.
Measured on `eslint-plugin-nestjs-security@2.1.0`, ESLint 8.0.0 and 8.39.0 throw on
load and 8.40.0 works — so the range now states the oldest minor the rules actually
run on ([#407](https://github.com/ofri-peretz/eslint/pull/407)).

**When a major gets supported:** either it holds ≥20% of weekly npm downloads, or it
is the next major after a currently-supported one (we ship support pre-emptively so
you can upgrade ahead of the curve, not behind it). A major is dropped only after two
consecutive refreshes below the gate _and_ a supported successor exists. Full policy:
[docs/ESLINT_VERSION_SUPPORT.md](./ESLINT_VERSION_SUPPORT.md).
