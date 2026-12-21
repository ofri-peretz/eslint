---
title: no-unnecessary-array-flat-depth
description: Disallow passing 1 as the depth argument of flat().
tags: ['maintainability', 'redundancy']
category: quality
autofix: false
---

> **Keywords:** no-unnecessary-array-flat-depth, flat, depth, Array.prototype.flat, ESLint rule, oxlint

<!-- @rule-summary -->

`Array#flat()` flattens one level by default, so `flat(1)` says the same thing as `flat()` with more noise. The rule reports a literal `1` passed as the only argument of a `.flat(…)` call.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                                                        |
| **Auto-Fix** | None                                                                                                                                                       |
| **Category** | Maintainability                                                                                                                                            |
| **Same as**  | [`unicorn/no-unnecessary-array-flat-depth`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-unnecessary-array-flat-depth.md) |

## Examples

### ❌ Incorrect

```js
const values = rows.flat(1);
```

### ✅ Correct

```js
const values = rows.flat();
```

## Options

This rule has no options.

## What is not reported

- `flat()` with no argument, or with any depth other than the literal `1`, such as `flat(2)`, `flat(Infinity)` or `flat(depth)`.
- Calls of a method named `flat` through computed access, optional calls, or private members (`this.#flat(1)`).
- Calls with more than one argument.

## Known False Negatives

- A depth held in a variable that equals 1 (`const d = 1; a.flat(d)`) is not reported.

## When Not To Use It

Turn it off if `unicorn/no-unnecessary-array-flat-depth` already runs on the same files.
