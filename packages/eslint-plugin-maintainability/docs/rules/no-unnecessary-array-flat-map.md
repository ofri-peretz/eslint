---
title: no-unnecessary-array-flat-map
description: Disallow flatMap() whose callback always returns a one-item array literal.
tags: ['maintainability', 'redundancy']
category: quality
autofix: false
---

> **Keywords:** no-unnecessary-array-flat-map, flatMap, map, one-item array, ESLint rule, oxlint

<!-- @rule-summary -->

`flatMap(x => [expr])` wraps each result in an array only for `flatMap` to unwrap it again. Since every callback returns exactly one item, `map(x => expr)` says the same thing directly. The rule reports that case.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                                                                |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Severity** | Low                                                                                                                                                    |
| **Auto-Fix** | None                                                                                                                                                   |
| **Category** | Maintainability                                                                                                                                        |
| **Same as**  | [`unicorn/no-unnecessary-array-flat-map`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-unnecessary-array-flat-map.md) |

## Examples

### ❌ Incorrect

```js
const ids = rows.flatMap((row) => [row.id]);
```

### ✅ Correct

```js
const ids = rows.map((row) => row.id);
```

## Options

This rule has no options.

## What is not reported

- Callbacks with a block body, with two or more parameters, with a default or destructured parameter, or that are async.
- Callbacks that return an array with zero items, two or more items, a spread, or a hole.
- Callbacks that are not arrow functions (named functions, identifiers).
- `flatMap` called with a second (`this`) argument, or through a computed, optional or private member.

## Known False Negatives

- Conditional forms such as `flatMap(x => (x ? [x] : []))` are not reported.
- A callback that returns a one-item array held in a variable is not reported.

## When Not To Use It

Turn it off if `unicorn/no-unnecessary-array-flat-map` already runs on the same files.
