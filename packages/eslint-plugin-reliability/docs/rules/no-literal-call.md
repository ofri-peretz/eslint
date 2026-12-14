---
title: no-literal-call
description: Disallow calling a literal as if it were a function.
tags: ['reliability', 'logic']
category: quality
autofix: false
---

> **Keywords:** no-literal-call, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

A literal is not callable, so `5()`, `'a'()` or `` `x`() `` always throws a TypeError. It is nearly always a missing operator or tag, such as `1 +
(2)` joined by a line break, or a template tag that was dropped. The rule reports the literal or template literal used as a callee.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                   |
| ------------ | ----------------------------------------------------------------------------------------- |
| **Severity** | Medium                                                                                    |
| **Auto-Fix** | No                                                                                        |
| **Category** | Reliability                                                                               |
| **Same as**  | [`sonarjs/no-literal-call`](https://sonarsource.github.io/rspec/#/rspec/S6958/javascript) |

## Examples

### ❌ Incorrect

```js
const a = 'total'(items);
const b = 5(x);
const c = `row`(cells);
```

### ✅ Correct

```js
const a = total(items);
const b = 5 * x;
const c = tag`row`;
```

## What is not reported

- `new 5()`: a `NewExpression`, not a call.
- A tagged template (`` tag`row` ``) and any identifier, member or function expression callee.

## Options

This rule has no options.

## Known False Negatives

- A literal reached through a `const` (`const n = 5; n()`) is not followed.

## When Not To Use It

Turn it off if `sonarjs/no-literal-call` already runs on the same files.
