---
title: no-repeated-compound-target
description: Disallow `a += a + b`, where the compound assignment applies the target twice.
tags: ['reliability', 'assignment', 'logic']
category: quality
autofix: false
---

> **Keywords:** no-repeated-compound-target, compound assignment, misrefactored assignment, plus equals, ESLint rule, oxlint

<!-- @rule-summary -->

`a += a + b` means `a = a + a + b`. It is what is left when `a = a + b` is half-converted to `a += b`. The rule reports a compound arithmetic or bitwise assignment whose right side repeats the target with the same operator, and suggests removing the repeat.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                            |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | High                                                                                                                                               |
| **Auto-Fix** | Suggestion                                                                                                                                         |
| **Category** | Reliability                                                                                                                                        |
| **Same as**  | [`unicorn/no-misrefactored-assignment`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-misrefactored-assignment.md) |

## Examples

### ❌ Incorrect

```js
total += total + price;
count *= factor * count;
this.offset -= this.offset - step;
```

### ✅ Correct

```js
total += price;
total = total + price;
this.offset -= step;
```

The target is matched however it is spelled: `o.x` and `o["x"]` are the same reference, and TypeScript wrappers (`a as number`, `a!`) are seen through.

## What is not reported

- Logical assignments (`a ||= a || b`).
- A different operator on the right (`a += a * b`).
- For `-`, `/`, `%`, `**` and shifts, the target on the right only (`a -= b - a`), which changes the meaning.
- Targets reached through a call or optional chain, which may not be the same value.
- A variable key against a literal one (`o[k] += o['k'] + 1`).

## Options

This rule has no options.

## Known False Negatives

- A repeat nested deeper (`a += (a + b) + c`) is not reported.
- Aliases of the target (`const t = a; a += t + 1`) are not followed.

## When Not To Use It

Turn it off if `unicorn/no-misrefactored-assignment` already runs on the same files.
