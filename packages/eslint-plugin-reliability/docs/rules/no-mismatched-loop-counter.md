---
title: no-mismatched-loop-counter
description: Disallow a `for` loop whose update clause changes a variable its test never checks.
tags: ['reliability', 'loops', 'logic']
category: quality
autofix: false
---

> **Keywords:** no-mismatched-loop-counter, misplaced loop counter, for loop update, ESLint rule, oxlint, ESLint rule, oxlint

<!-- @rule-summary -->

A `for` loop that tests one variable and updates another, as in `for (i = 0; i < n; j++)`, usually never ends or ends at the wrong time. The usual cause is a typo or a copy-paste from an inner loop.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                        |
| ------------ | -------------------------------------------------------------------------------------------------------------- |
| **Severity** | High                                                                                                           |
| **Auto-Fix** | None                                                                                                           |
| **Category** | Reliability                                                                                                    |
| **Same as**  | [`sonarjs/misplaced-loop-counter`](https://sonarsource.github.io/rspec/#/rspec/?search=misplaced-loop-counter) |

## Examples

### ❌ Incorrect

```js
for (let i = 0; i < 10; j++) {}
for (let i = 0; check(); i++) {}
```

### ✅ Correct

```js
for (let i = 0; i < 10; i++) {}
for (let i = 0; i < 10; j++, i++) {}
for (i = 0, j = n - 1; i < n; j = i++) {} // walks the edges of a ring
```

## What is not reported

- A loop with no test or no update.
- A test and an update that share a name, including the root of a member chain (`x.a` and `x.b`) and call arguments (`check(i)`).
- A `++`/`--` assigned in the update, `j = i++` or `i = ++j`: it steps both names.
- A bare call update such as `step()`, which names nothing to compare.

## Options

This rule has no options.

## Known False Negatives

- A `for` whose test and update both name a variable, but the wrong pair (`for (i = 0; i < n; j++)` with `i` also used elsewhere in the test).
- Loops whose counter is a property (`this.i`) are compared by their key text only.
- Test or update built by a function call: the call's arguments are not followed.

## When Not To Use It

Turn it off if `sonarjs/misplaced-loop-counter` already runs on the same files.
