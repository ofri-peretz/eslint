---
slug: quality-rule-gap
opened: 2026-12-06
packages: []
cases: []
---

# Intent — close the quality-rule gap to unicorn and sonarjs

> Stage 1 artifact. Opened to make "the first place people look for lint rules"
> measurable for code quality, after security. Each rule PR that follows adds its
> own intent; this one holds the gap list, the order and the parity bar.
> Rewritten 2026-12-06: the goal is full compatibility with both plugins, graded
> by their own tests, and beating them on measured numbers. It was "the rules
> that catch bugs".

**Status:** review · **Opened:** 2026-12-06 · **Owner:** @ofri-peretz

---

## What is wanted

A team on `eslint-plugin-unicorn` or `eslint-plugin-sonarjs` can drop either one
and keep every check it gave them, and gain more. Concretely:

1. **Every competitor rule has an answer.** Each of the 379 unicorn and 283
   sonarjs rules maps to one of ours, an ESLint core rule, prettier, or a
   framework plugin of ours, or is listed as excluded with the reason. None
   is left unmapped.
2. **Parity is graded by the incumbent's own tests** (PRINCIPLES.md, "drop-in
   compatibility graded by the incumbent's own tests"). For each mapped rule we
   run the competitor's own `valid` and `invalid` cases, at a pinned release,
   against our rule. The floor is 100% of the cases that are in scope, with
   every skipped case listed with its reason (type information, an option we
   don't support yet, a style prettier owns).
3. **We beat them on measured numbers, not on rule count:**
   - false positives and false negatives on a shared real-code corpus;
   - lint time per 1k files, ESLint and oxlint runtime both;
   - fix coverage: the share of their autofixes we also fix;
   - checks they don't have, such as the mistakes AI-written code makes.

The rules ship in our quality plugins (`reliability`, `maintainability`,
`conventions`, `modernization`), bug-catching rules first (the ranked list
below), then the rest by category.

## Why now

`npx tsx scripts/quality-rule-gap.mts --summary` on 2026-12-06 (unicorn 80.0.0,
sonarjs 4.2.3, deprecated rules left out):

| Plugin  | Rules | covered | partial | missing | core | style | types | framework | covered / all | covered / in scope |
| ------- | ----: | ------: | ------: | ------: | ---: | ----: | ----: | --------: | ------------: | -----------------: |
| unicorn |   379 |      23 |       7 |     304 |   12 |    32 |     1 |         0 |          6.1% |               6.9% |
| sonarjs |   283 |      36 |      21 |      75 |   39 |     6 |    50 |        56 |         12.7% |              27.3% |

The full row-by-row list is [gap-list.md](./gap-list.md). ROADMAP.md said "~52
rules against unicorn 100+ and sonarjs ~60"; the real counts are 379 and 283.

## Affected users and systems

`eslint-plugin-reliability`, `eslint-plugin-maintainability`,
`eslint-plugin-conventions`, `eslint-plugin-modernization` and their
`oxlint-plugin-*` aliases gain rules. The docs site rule count and the ROADMAP
coverage line move.

## Constraints

- Type-unaware only (docs/RULE_AUTHORING.md, type-awareness policy). The 50
  sonarjs rules that set `requiresTypeChecking` are mapped as excluded, not
  built, unless the policy changes.
- No pure formatting rules that prettier owns, and no copies of rules ESLint core
  already ships (`no-dupe-else-if`, `no-fallthrough` and the like). Those count
  as mapped, to the core rule or prettier.
- The competitor's tests are run, never vendored into our source: a script
  fetches them at the pinned tag (MIT for unicorn, LGPL-3.0 for SonarJS, so we
  run them and keep only pass/fail counts and our own case IDs).
- Every new rule passes the new-rule gates: tests, docs page, LLM message format,
  oxlint runtime survey, fidelity model, mutation baseline, ILB case.
- Small PRs, 3–5 rules each.

## Success criteria

Headline number: **the pass rate on the competitors' own in-scope test cases**,
per plugin. Baseline not measured yet (the harness doesn't exist); target 100%
for both by 2027-06-30.

| Key result                                    | Baseline (2026-12-06) | Target (2027-06-30) | Measured by                         |
| --------------------------------------------- | --------------------: | ------------------: | ----------------------------------- |
| Rules mapped (ours, core, prettier, excluded) |        unicorn 75/379 |             379/379 | `quality-rule-gap.mts --summary`    |
|                                               |       sonarjs 208/283 |             283/283 | same                                |
| Own-test pass rate, in-scope cases            |          not measured |           100% each | parity harness (to build, first PR) |
| False positives on the shared corpus          |          not measured |     fewer than each | ILB / corpus run                    |
| Lint time per 1k files                        |          not measured |    faster than each | benchmark suite                     |
| Autofix coverage of their fixable rules       |          not measured |                100% | parity harness                      |

- `gap-list.md` stays generated by the script, and gains a pass-rate column.
- The first PR builds the parity harness and records the baseline for the rules
  we already cover, before more rules ship.
- Then: the ranked 20 below, then the "next after 20", then by category.

### Ranked missing rules

Ranked by: does it catch a real bug (a typo, a copy-paste slip, a promise misuse
that AI-written code makes often), is it in the competitor's recommended set, and
does it fit one of our quality plugins. Equivalents across the two plugins ship as
one rule. Our names say what the rule catches; they do not copy the
competitor's name, and the MAP in `scripts/quality-rule-gap.mts` records the match
(`interop.nativeEquivalent` is for oxlint built-ins only).

|   # | Rule (ours)                         | Matches                                                                 | Plugin          | Why                                                                     |
| --: | ----------------------------------- | ----------------------------------------------------------------------- | --------------- | ----------------------------------------------------------------------- |
|   1 | `no-identical-operands`             | sonarjs/no-identical-expressions, unicorn/no-duplicate-logical-operands | reliability     | `a === a`, `x && x`: copy-paste slip                                    |
|   2 | `no-combined-case-values`           | sonarjs/comma-or-logical-or-case                                        | reliability     | `case 1, 2:` matches only 2                                             |
|   3 | `no-transposed-assignment-operator` | sonarjs/non-existent-operator                                           | reliability     | `x =+ 1` meant `x += 1`                                                 |
|   4 | `no-overwritten-increment`          | sonarjs/no-useless-increment                                            | reliability     | `i = i++` never changes `i`                                             |
|   5 | `no-unthrown-error`                 | sonarjs/no-unthrown-error                                               | reliability     | `new Error()` built and dropped                                         |
|   6 | `no-all-identical-branches`         | sonarjs/no-all-duplicated-branches                                      | reliability     | every branch the same: the condition is dead                            |
|   7 | `no-duplicate-branch-body`          | sonarjs/no-duplicated-branches, unicorn/no-duplicate-if-branches        | reliability     | two branches with the same body                                         |
|   8 | `no-overwritten-element`            | sonarjs/no-element-overwrite                                            | reliability     | `a[i] = x; a[i] = y;`                                                   |
|   9 | `no-label-in-switch`                | sonarjs/no-case-label-in-switch                                         | reliability     | `label:` inside a switch, a mistyped `case`                             |
|  10 | `no-then-property`                  | unicorn/no-thenable                                                     | reliability     | an object with `then` hijacks `await`                                   |
|  11 | `no-await-in-promise-combinator`    | unicorn/no-await-in-promise-methods                                     | reliability     | `Promise.all([await a, await b])` runs serially                         |
|  12 | `no-single-promise-combinator`      | unicorn/no-single-promise-in-promise-methods                            | reliability     | `Promise.all([p])`                                                      |
|  13 | `no-redundant-promise-wrap`         | unicorn/no-useless-promise-resolve-reject                               | maintainability | `return Promise.resolve(x)` in async                                    |
|  14 | `no-inline-listener-removal`        | unicorn/no-invalid-remove-event-listener                                | reliability     | removing a fresh function removes nothing                               |
|  15 | `prefer-merged-if`                  | sonarjs/no-collapsible-if                                               | maintainability | nested ifs that are one `&&`                                            |
|  16 | `prefer-direct-boolean-return`      | sonarjs/prefer-single-boolean-return                                    | maintainability | `if (c) return true; return false;`                                     |
|  17 | `no-redundant-jump`                 | sonarjs/no-redundant-jump, unicorn/no-useless-continue                  | maintainability | trailing `return;` / `continue;`                                        |
|  18 | `no-negated-comparison`             | sonarjs/no-inverted-boolean-check                                       | maintainability | `!(a === b)`                                                            |
|  19 | `no-blanket-eslint-disable`         | unicorn/no-abusive-eslint-disable                                       | conventions     | a blanket `eslint-disable` hides every rule, a common AI-agent shortcut |
|  20 | `no-empty-file`                     | unicorn/no-empty-file                                                   | conventions     | generated or emptied files left behind                                  |
|  21 | `no-xor-as-power`                   | unicorn/no-xor-as-exponentiation                                        | reliability     | `2 ^ 8` is 10, not 256                                                  |
|  22 | `no-negated-equality-operand`       | unicorn/no-negation-in-equality-check                                   | reliability     | `!a === b` negates `a`, not the comparison                              |
|  23 | `no-repeated-compound-target`       | unicorn/no-misrefactored-assignment                                     | reliability     | `a += a + b` adds `a` twice                                             |
|  24 | `no-always-zero-arithmetic`         | unicorn/no-constant-zero-expression                                     | reliability     | `x * 0` is always 0, a leftover or a typo                               |
|  25 | `no-impossible-length-comparison`   | unicorn/no-impossible-length-comparison                                 | reliability     | `arr.length < 0` is never true                                          |
|  26 | `no-loop-counter-reassignment`      | sonarjs/updated-loop-counter                                            | reliability     | changing a `for` counter in the body skips or repeats items             |
|  27 | `no-equality-loop-exit`             | sonarjs/no-equals-in-for-termination                                    | reliability     | `i !== n` loops forever when the step jumps over `n`                    |
|  28 | `no-boolean-sort-comparator`        | unicorn/no-boolean-sort-comparator                                      | reliability     | a comparator returning `a > b` never sorts                              |
|  29 | `no-shared-fill-reference`          | unicorn/no-array-fill-with-reference-type                               | reliability     | `fill([])` puts one shared array in every slot                          |
|  30 | `no-duplicate-set-entry`            | unicorn/no-duplicate-set-values                                         | reliability     | a repeated `new Set([...])` literal entry is a typo                     |
|  31 | `no-literal-call`                   | sonarjs/no-literal-call                                                 | reliability     | calling a literal always throws                                         |
|  32 | `no-void-result-use`                | sonarjs/no-use-of-empty-return-value                                    | reliability     | using the result of a function that returns nothing                     |
|  33 | `no-extra-arguments`                | sonarjs/no-extra-arguments                                              | reliability     | arguments a local function never reads                                  |
|  34 | `no-impossible-char-comparison`     | unicorn/no-invalid-character-comparison                                 | reliability     | comparing one character to a longer string is never true                |
|  35 | `no-double-promise-settle`          | unicorn/no-multiple-promise-resolver-calls                              | reliability     | a second `resolve()` or `reject()` is silently ignored                  |
|  36 | `no-identity-compound-assignment`   | unicorn/no-useless-compound-assignment                                  | maintainability | `x += 0` and `x *= 1` do nothing                                        |
|  37 | `no-redundant-boolean-comparison`   | sonarjs/no-redundant-boolean                                            | maintainability | `x === true` and `cond ? true : false` add noise                        |
|  38 | `no-redundant-comparison`           | unicorn/no-redundant-comparison                                         | maintainability | `a > 1 && a > 2` repeats a weaker test                                  |
|  39 | `no-nested-switch`                  | sonarjs/no-nested-switch                                                | maintainability | a switch inside a case hides control flow                               |
|  40 | `prefer-while-loop`                 | sonarjs/prefer-while                                                    | maintainability | `for (;cond;)` is a `while` loop                                        |

Ranks 21–40 were chosen on 2026-12-13 after a triage pass that marked 63 rules as
style, framework or core in `scripts/quality-rule-gap.mts`. Next after 40: unicorn
`new-for-builtins`, `throw-new-error`,
`prefer-number-properties`, `no-array-callback-reference`, `prefer-structured-clone`,
`no-useless-spread`.

### Sonarjs triage (2026-12-14): build or skip

Every sonarjs rule still `missing` (27) or `partial` (21) in `gap-list.md`, with the call. Build order follows
the ranked list (31-40 first), then the rest of the build list in the order shown.

**Missing, build (24):** `no-literal-call` (31), `no-use-of-empty-return-value` (32), `no-extra-arguments` (33),
`no-redundant-boolean` (37), `no-nested-switch` (39), `prefer-while` (40), `no-nested-assignment`,
`no-redundant-assignments`, `no-gratuitous-expressions`, `no-global-this`, `no-duplicate-in-composite`,
`stateful-regex`, `inconsistent-function-call`, `no-floating-point-equality`, `max-switch-cases`,
`no-nested-template-literals`, `no-nested-functions`, `future-reserved-words`, `prefer-promise-shorthand`,
`redundant-type-aliases`, `prefer-type-guard`, `weak-ssl`, `file-permissions`, `no-hardcoded-ip`:
each catches a bug or removable noise with syntax or scope information alone.

**Missing, skip (3):** `expression-complexity` (a metric, `cognitive-complexity` already bounds it),
`no-duplicate-string` (noisy, low bug yield, a threshold preference), `no-internal-api-use` (needs type information).

**Partial, extend the mapped rule (build):** `no-try-promise` (reliability, a promise returned inside `try` without
`await`), `no-weak-keys`, `no-os-command-from-path`, `unverified-hostname`, `file-uploads`, `publicly-writable-directories`,
`x-powered-by`, `pseudo-random`, `no-default-utility-imports`, `prefer-native-lodash-alternative`: the mapped rule
passes part of sonarjs's own cases; the failing cases are listed by `PARITY_DEBUG`.

**Partial, skip (11):** `aws-iam-*` (4, one IAM rule covers the policy shapes, the rest is vendor wording),
`cyclomatic-complexity` and `nested-control-flow` (metrics already enforced by `nested-complexity-hotspots`),
`deprecation` (needs type information), `fixme-tag` and `todo-tag` (matched by `expiring-todo-comments`, tag
tracking is not a bug), `null-dereference` (needs flow analysis, `no-missing-null-checks` is the reachable part),
`review-blockchain-mnemonic` (a wallet phrase is a secret, `no-hardcoded-credentials` covers the shape).

## Open questions

- unicorn's 304 "missing" are mostly preferences (`prefer-*`, `no-array-*`
  style choices). Under full compatibility they ship too, after the bug-catching
  rules. Open: do the preferences go in `modernization` and `conventions`, or in a
  new plugin, so a team can take the bug rules without the style opinions?
  Default: existing plugins, off in `recommended` unless the competitor
  recommends them.
- The 50 type-aware sonarjs rules: keep them excluded (default), or lift the
  type-awareness policy for a separate opt-in config?

## Lane B sort (2026-12-14)

Lane B is every remaining rule whose target plugin is `modernization`, `conventions`, `node-security`, `express-security` or `browser-security`. One line per rule: built, or skipped with the reason. A security plugin only takes rules that fit its own subject: `node-security` is Node core APIs, so AWS CDK, wallet and hardcoded-IP rules do not move in.

Build order: security and conventions first, then modernization in PRs of 8-10.

| Rule                                                | Decision | Target plugin / reason                                                                                                    |
| --------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------- |
| `unicorn/no-document-cookie`                        | build    | browser-security                                                                                                          |
| `unicorn/no-ineffective-csp-directives`             | build    | browser-security                                                                                                          |
| `unicorn/no-invalid-integrity`                      | build    | browser-security                                                                                                          |
| `unicorn/no-javascript-url`                         | build    | browser-security                                                                                                          |
| `unicorn/require-css-escape`                        | build    | browser-security                                                                                                          |
| `sonarjs/fixme-tag`                                 | build    | conventions                                                                                                               |
| `sonarjs/future-reserved-words`                     | skip     | reserved words are a parser error on modern targets, nothing to catch                                                     |
| `sonarjs/todo-tag`                                  | build    | conventions                                                                                                               |
| `unicorn/custom-error-definition`                   | build    | conventions                                                                                                               |
| `unicorn/import-style`                              | skip     | depends on per-project import config, no default that is not an opinion                                                   |
| `unicorn/no-exports-in-scripts`                     | skip     | needs a script-vs-module decision per file, not decidable from the AST                                                    |
| `unicorn/no-useless-re-export`                      | build    | conventions                                                                                                               |
| `unicorn/prefer-export-from`                        | build    | conventions                                                                                                               |
| `unicorn/require-module-attributes`                 | build    | conventions                                                                                                               |
| `unicorn/require-module-specifiers`                 | build    | conventions                                                                                                               |
| `sonarjs/file-uploads`                              | build    | express-security                                                                                                          |
| `sonarjs/x-powered-by`                              | build    | express-security                                                                                                          |
| `sonarjs/deprecation`                               | skip     | needs type information (deprecation tags, private API surface)                                                            |
| `sonarjs/no-default-utility-imports`                | skip     | lodash migration needs the lodash method table and an import graph, low demand                                            |
| `sonarjs/no-global-this`                            | build    | modernization                                                                                                             |
| `sonarjs/no-internal-api-use`                       | skip     | needs type information (deprecation tags, private API surface)                                                            |
| `sonarjs/prefer-native-lodash-alternative`          | skip     | lodash migration needs the lodash method table and an import graph, low demand                                            |
| `sonarjs/prefer-promise-shorthand`                  | build    | modernization                                                                                                             |
| `sonarjs/prefer-while`                              | build    | modernization                                                                                                             |
| `unicorn/better-dom-traversing`                     | skip     | pure style or a project-wide immutability policy, not a modernization (ESLint core or prettier owns the opinion)          |
| `unicorn/consistent-date-clone`                     | skip     | needs type information (deprecation tags, private API surface)                                                            |
| `unicorn/consistent-empty-array-spread`             | skip     | needs type information (deprecation tags, private API surface)                                                            |
| `unicorn/consistent-json-file-read`                 | skip     | needs type information (deprecation tags, private API surface)                                                            |
| `unicorn/consistent-optional-chaining`              | skip     | needs type information (deprecation tags, private API surface)                                                            |
| `unicorn/new-for-builtins`                          | build    | modernization                                                                                                             |
| `unicorn/no-array-from-fill`                        | build    | modernization                                                                                                             |
| `unicorn/no-array-front-mutation`                   | skip     | pure style or a project-wide immutability policy, not a modernization (ESLint core or prettier owns the opinion)          |
| `unicorn/no-array-reverse`                          | skip     | pure style or a project-wide immutability policy, not a modernization (ESLint core or prettier owns the opinion)          |
| `unicorn/no-array-sort`                             | skip     | pure style or a project-wide immutability policy, not a modernization (ESLint core or prettier owns the opinion)          |
| `unicorn/no-array-sort-for-min-max`                 | skip     | pure style or a project-wide immutability policy, not a modernization (ESLint core or prettier owns the opinion)          |
| `unicorn/no-array-splice`                           | skip     | pure style or a project-wide immutability policy, not a modernization (ESLint core or prettier owns the opinion)          |
| `unicorn/no-collection-bracket-access`              | build    | modernization                                                                                                             |
| `unicorn/no-for-loop`                               | build    | modernization                                                                                                             |
| `unicorn/no-instanceof-builtins`                    | build    | modernization                                                                                                             |
| `unicorn/no-magic-array-flat-depth`                 | build    | modernization                                                                                                             |
| `unicorn/no-new-array`                              | build    | modernization                                                                                                             |
| `unicorn/prefer-abort-signal-any`                   | skip     | targets runtimes too new to matter (ES2025+, Temporal, Iterator helpers, Uint8Array base64, explicit resource management) |
| `unicorn/prefer-abort-signal-timeout`               | build    | modernization                                                                                                             |
| `unicorn/prefer-add-event-listener`                 | build    | modernization                                                                                                             |
| `unicorn/prefer-add-event-listener-options`         | build    | modernization                                                                                                             |
| `unicorn/prefer-aggregate-error`                    | build    | modernization                                                                                                             |
| `unicorn/prefer-array-find`                         | build    | modernization                                                                                                             |
| `unicorn/prefer-array-flat`                         | build    | modernization                                                                                                             |
| `unicorn/prefer-array-flat-map`                     | build    | modernization                                                                                                             |
| `unicorn/prefer-array-from-async`                   | skip     | targets runtimes too new to matter (ES2025+, Temporal, Iterator helpers, Uint8Array base64, explicit resource management) |
| `unicorn/prefer-array-from-map`                     | build    | modernization                                                                                                             |
| `unicorn/prefer-array-from-range`                   | build    | modernization                                                                                                             |
| `unicorn/prefer-array-index-of`                     | build    | modernization                                                                                                             |
| `unicorn/prefer-array-iterable-methods`             | skip     | needs type information (deprecation tags, private API surface)                                                            |
| `unicorn/prefer-array-last-methods`                 | skip     | needs type information (deprecation tags, private API surface)                                                            |
| `unicorn/prefer-array-slice`                        | build    | modernization                                                                                                             |
| `unicorn/prefer-array-some`                         | build    | modernization                                                                                                             |
| `unicorn/prefer-await`                              | build    | modernization                                                                                                             |
| `unicorn/prefer-bigint-literals`                    | build    | modernization                                                                                                             |
| `unicorn/prefer-blob-reading-methods`               | build    | modernization                                                                                                             |
| `unicorn/prefer-classlist-toggle`                   | build    | modernization                                                                                                             |
| `unicorn/prefer-date-now`                           | build    | modernization                                                                                                             |
| `unicorn/prefer-default-parameters`                 | build    | modernization                                                                                                             |
| `unicorn/prefer-direct-iteration`                   | build    | modernization                                                                                                             |
| `unicorn/prefer-dispose`                            | skip     | targets runtimes too new to matter (ES2025+, Temporal, Iterator helpers, Uint8Array base64, explicit resource management) |
| `unicorn/prefer-dom-node-append`                    | build    | modernization                                                                                                             |
| `unicorn/prefer-dom-node-html-methods`              | build    | modernization                                                                                                             |
| `unicorn/prefer-dom-node-remove`                    | build    | modernization                                                                                                             |
| `unicorn/prefer-dom-node-replace-children`          | build    | modernization                                                                                                             |
| `unicorn/prefer-error-is-error`                     | skip     | targets runtimes too new to matter (ES2025+, Temporal, Iterator helpers, Uint8Array base64, explicit resource management) |
| `unicorn/prefer-escaped-irregular-whitespace`       | skip     | pure style or a project-wide immutability policy, not a modernization (ESLint core or prettier owns the opinion)          |
| `unicorn/prefer-flat-math-min-max`                  | build    | modernization                                                                                                             |
| `unicorn/prefer-get-or-insert-computed`             | skip     | targets runtimes too new to matter (ES2025+, Temporal, Iterator helpers, Uint8Array base64, explicit resource management) |
| `unicorn/prefer-global-number-constants`            | build    | modernization                                                                                                             |
| `unicorn/prefer-global-this`                        | build    | modernization                                                                                                             |
| `unicorn/prefer-group-by`                           | build    | modernization                                                                                                             |
| `unicorn/prefer-has-check`                          | build    | modernization                                                                                                             |
| `unicorn/prefer-import-meta-properties`             | build    | modernization                                                                                                             |
| `unicorn/prefer-includes`                           | build    | modernization                                                                                                             |
| `unicorn/prefer-includes-over-repeated-comparisons` | build    | modernization                                                                                                             |
| `unicorn/prefer-iterable-in-constructor`            | build    | modernization                                                                                                             |
| `unicorn/prefer-iterator-concat`                    | skip     | targets runtimes too new to matter (ES2025+, Temporal, Iterator helpers, Uint8Array base64, explicit resource management) |
| `unicorn/prefer-iterator-helpers`                   | skip     | targets runtimes too new to matter (ES2025+, Temporal, Iterator helpers, Uint8Array base64, explicit resource management) |
| `unicorn/prefer-iterator-to-array`                  | skip     | targets runtimes too new to matter (ES2025+, Temporal, Iterator helpers, Uint8Array base64, explicit resource management) |
| `unicorn/prefer-iterator-to-array-at-end`           | skip     | targets runtimes too new to matter (ES2025+, Temporal, Iterator helpers, Uint8Array base64, explicit resource management) |
| `unicorn/prefer-iterator-zip`                       | skip     | targets runtimes too new to matter (ES2025+, Temporal, Iterator helpers, Uint8Array base64, explicit resource management) |
| `unicorn/prefer-json-import`                        | skip     | pure style or a project-wide immutability policy, not a modernization (ESLint core or prettier owns the opinion)          |
| `unicorn/prefer-keyboard-event-key`                 | build    | modernization                                                                                                             |
| `unicorn/prefer-location-assign`                    | build    | modernization                                                                                                             |
| `unicorn/prefer-map-from-entries`                   | build    | modernization                                                                                                             |
| `unicorn/prefer-math-abs`                           | build    | modernization                                                                                                             |
| `unicorn/prefer-math-constants`                     | build    | modernization                                                                                                             |
| `unicorn/prefer-math-min-max`                       | build    | modernization                                                                                                             |
| `unicorn/prefer-math-trunc`                         | build    | modernization                                                                                                             |
| `unicorn/prefer-modern-dom-apis`                    | build    | modernization                                                                                                             |
| `unicorn/prefer-modern-math-apis`                   | build    | modernization                                                                                                             |
| `unicorn/prefer-module`                             | skip     | pure style or a project-wide immutability policy, not a modernization (ESLint core or prettier owns the opinion)          |
| `unicorn/prefer-native-coercion-functions`          | build    | modernization                                                                                                             |
| `unicorn/prefer-negative-index`                     | build    | modernization                                                                                                             |
| `unicorn/prefer-number-coercion`                    | build    | modernization                                                                                                             |
| `unicorn/prefer-number-is-safe-integer`             | build    | modernization                                                                                                             |
| `unicorn/prefer-number-properties`                  | build    | modernization                                                                                                             |
| `unicorn/prefer-object-define-properties`           | build    | modernization                                                                                                             |
| `unicorn/prefer-object-destructuring-defaults`      | skip     | needs type information (deprecation tags, private API surface)                                                            |
| `unicorn/prefer-object-from-entries`                | build    | modernization                                                                                                             |
| `unicorn/prefer-object-iterable-methods`            | build    | modernization                                                                                                             |
| `unicorn/prefer-observer-apis`                      | skip     | targets runtimes too new to matter (ES2025+, Temporal, Iterator helpers, Uint8Array base64, explicit resource management) |
| `unicorn/prefer-options-parameter`                  | skip     | needs type information (deprecation tags, private API surface)                                                            |
| `unicorn/prefer-path2d`                             | skip     | targets runtimes too new to matter (ES2025+, Temporal, Iterator helpers, Uint8Array base64, explicit resource management) |
| `unicorn/prefer-private-class-fields`               | build    | modernization                                                                                                             |
| `unicorn/prefer-promise-static-methods`             | build    | modernization                                                                                                             |
| `unicorn/prefer-promise-try`                        | skip     | targets runtimes too new to matter (ES2025+, Temporal, Iterator helpers, Uint8Array base64, explicit resource management) |
| `unicorn/prefer-promise-with-resolvers`             | build    | modernization                                                                                                             |
| `unicorn/prefer-prototype-methods`                  | build    | modernization                                                                                                             |
| `unicorn/prefer-query-selector`                     | build    | modernization                                                                                                             |
| `unicorn/prefer-queue-microtask`                    | build    | modernization                                                                                                             |
| `unicorn/prefer-reflect-apply`                      | build    | modernization                                                                                                             |
| `unicorn/prefer-regexp-escape`                      | skip     | targets runtimes too new to matter (ES2025+, Temporal, Iterator helpers, Uint8Array base64, explicit resource management) |
| `unicorn/prefer-regexp-exec`                        | build    | modernization                                                                                                             |
| `unicorn/prefer-regexp-test`                        | build    | modernization                                                                                                             |
| `unicorn/prefer-response-static-json`               | skip     | targets runtimes too new to matter (ES2025+, Temporal, Iterator helpers, Uint8Array base64, explicit resource management) |
| `unicorn/prefer-scoped-selector`                    | skip     | pure style or a project-wide immutability policy, not a modernization (ESLint core or prettier owns the opinion)          |
| `unicorn/prefer-set-has`                            | build    | modernization                                                                                                             |
| `unicorn/prefer-set-methods`                        | skip     | targets runtimes too new to matter (ES2025+, Temporal, Iterator helpers, Uint8Array base64, explicit resource management) |
| `unicorn/prefer-set-size`                           | build    | modernization                                                                                                             |
| `unicorn/prefer-simple-sort-comparator`             | build    | modernization                                                                                                             |
| `unicorn/prefer-single-array-predicate`             | build    | modernization                                                                                                             |
| `unicorn/prefer-single-call`                        | skip     | needs type information (deprecation tags, private API surface)                                                            |
| `unicorn/prefer-single-replace`                     | build    | modernization                                                                                                             |
| `unicorn/prefer-split-limit`                        | build    | modernization                                                                                                             |
| `unicorn/prefer-spread`                             | build    | modernization                                                                                                             |
| `unicorn/prefer-string-match-all`                   | build    | modernization                                                                                                             |
| `unicorn/prefer-string-pad-start-end`               | build    | modernization                                                                                                             |
| `unicorn/prefer-string-repeat`                      | build    | modernization                                                                                                             |
| `unicorn/prefer-string-replace-all`                 | build    | modernization                                                                                                             |
| `unicorn/prefer-string-slice`                       | build    | modernization                                                                                                             |
| `unicorn/prefer-string-starts-ends-with`            | build    | modernization                                                                                                             |
| `unicorn/prefer-string-trim-start-end`              | build    | modernization                                                                                                             |
| `unicorn/prefer-structured-clone`                   | build    | modernization                                                                                                             |
| `unicorn/prefer-temporal`                           | skip     | targets runtimes too new to matter (ES2025+, Temporal, Iterator helpers, Uint8Array base64, explicit resource management) |
| `unicorn/prefer-temporal-conversion`                | skip     | targets runtimes too new to matter (ES2025+, Temporal, Iterator helpers, Uint8Array base64, explicit resource management) |
| `unicorn/prefer-toggle-attribute`                   | build    | modernization                                                                                                             |
| `unicorn/prefer-top-level-await`                    | build    | modernization                                                                                                             |
| `unicorn/prefer-type-error`                         | build    | modernization                                                                                                             |
| `unicorn/prefer-uint8array-base64`                  | skip     | targets runtimes too new to matter (ES2025+, Temporal, Iterator helpers, Uint8Array base64, explicit resource management) |
| `unicorn/prefer-uint8array-hex`                     | skip     | targets runtimes too new to matter (ES2025+, Temporal, Iterator helpers, Uint8Array base64, explicit resource management) |
| `unicorn/prefer-url-can-parse`                      | build    | modernization                                                                                                             |
| `unicorn/prefer-url-href`                           | build    | modernization                                                                                                             |
| `unicorn/prefer-url-search-parameters`              | build    | modernization                                                                                                             |
| `unicorn/prefer-while-loop-condition`               | build    | modernization                                                                                                             |
| `unicorn/throw-new-error`                           | build    | modernization                                                                                                             |
| `sonarjs/aws-iam-all-privileges`                    | skip     | AWS CDK IAM policy shape, not a Node core API: does not belong in node-security                                           |
| `sonarjs/aws-iam-all-resources-accessible`          | skip     | AWS CDK IAM policy shape, not a Node core API: does not belong in node-security                                           |
| `sonarjs/aws-iam-privilege-escalation`              | skip     | AWS CDK IAM policy shape, not a Node core API: does not belong in node-security                                           |
| `sonarjs/aws-iam-public-access`                     | skip     | AWS CDK IAM policy shape, not a Node core API: does not belong in node-security                                           |
| `sonarjs/file-permissions`                          | build    | node-security                                                                                                             |
| `sonarjs/no-hardcoded-ip`                           | skip     | hardcoded IPs are a secrets or config concern, not Node core: belongs to secure-coding                                    |
| `sonarjs/no-os-command-from-path`                   | build    | node-security                                                                                                             |
| `sonarjs/no-weak-keys`                              | build    | node-security                                                                                                             |
| `sonarjs/pseudo-random`                             | skip     | already covered by no-math-random-crypto and no-cryptojs-weak-random                                                      |
| `sonarjs/publicly-writable-directories`             | build    | node-security                                                                                                             |
| `sonarjs/review-blockchain-mnemonic`                | skip     | crypto-wallet secrets, not Node core: belongs to secure-coding                                                            |
| `sonarjs/unverified-hostname`                       | build    | node-security                                                                                                             |
| `sonarjs/weak-ssl`                                  | build    | node-security                                                                                                             |
| `unicorn/no-unsafe-buffer-conversion`               | build    | node-security                                                                                                             |
