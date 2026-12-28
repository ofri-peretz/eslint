---
title: no-useless-compound-assignment
description: Disallow compound assignments that leave a number unchanged, such as x += 0 and x *= 1.
tags: ['maintainability', 'unnecessary-code']
category: quality
autofix: false
---

> **Keywords:** no-useless-compound-assignment, ESLint rule, oxlint

<!-- @rule-summary -->

`x += 0`, `x -= 0`, `x *= 1`, `x /= 1` and `x **= 1` do nothing to a number. They are reported only when the variable is a `let` or `const` that is provably always a number.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                                                                  |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                                                      |
| **Auto-Fix** | None                                                                                                                                                     |
| **Category** | Maintainability                                                                                                                                          |
| **Same as**  | [`unicorn/no-useless-compound-assignment`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-compound-assignment.md) |

## Examples

### ❌ Incorrect

```js
let total = 0;
total += 0;
let scale = 1;
scale *= 1;
```

### ✅ Correct

```js
let total = 0;
total += step;
```

## Options

This rule has no options.

## What is not reported

- `var` variables, parameters, destructured bindings and properties: their value is not provable.
- Variables written anywhere with a non-numeric value (string concatenation, logical assignment, a call result).
- `x += 0` on a string, bigint or unknown value, where it converts or concatenates.
- Other operators and other constants (`x += 1`, `x *= 2`).

## Known False Negatives

- `function f(n) { n += 0; }` is not reported: the parameter may be a string.
- Code that uses `eval` or `with` to rewrite the variable is not considered.

## When Not To Use It

Turn it off if you use `x += 0` as a deliberate numeric coercion (prefer `Number(x)` instead).
