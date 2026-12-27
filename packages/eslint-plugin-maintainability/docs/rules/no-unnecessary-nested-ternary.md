---
title: no-unnecessary-nested-ternary
description: Disallow a nested ternary that repeats a branch of the outer ternary.
tags: ['maintainability', 'readability']
category: quality
autofix: false
---

> **Keywords:** no-unnecessary-nested-ternary, nested ternary, conditional expression, ESLint rule, oxlint

<!-- @rule-summary -->

`a ? (b ? x : y) : y` is `a && b ? x : y`, and `a ? x : (b ? x : y)` is `a || b ? x : y`. The rule reports a nested ternary that repeats a branch of the outer one, because the two levels say what one condition says.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                                                                           |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                                                               |
| **Auto-Fix** | None                                                                                                                                                              |
| **Category** | Maintainability                                                                                                                                                   |
| **Same as**  | [`unicorn/no-unnecessary-nested-ternary`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-unnecessary-nested-ternary.md) (narrower) |

## Examples

### ❌ Incorrect

```js
const label = isAdmin ? (isOwner ? 'owner' : 'member') : 'member';
const access = isAdmin ? 'full' : isOwner ? 'full' : 'none';
```

### ✅ Correct

```js
const label = isAdmin && isOwner ? 'owner' : 'member';
const access = isAdmin || isOwner ? 'full' : 'none';
```

## Options

This rule has no options.

## What is not reported

- Branches that differ in any token: `y` and `y as T` are not the same, and a string quoted differently (`'y'` and `"y"`) is not the same.
- A nested ternary whose three values are all different.
- A ternary in the condition position.

## Known False Negatives

- Branches that are equivalent but spelled differently (`!a` and `a === false`) are not matched. `o.k` and `o['k']` count as the same.
- The unicorn rule also finds chains whose tests exclude each other (`a === 1 ? x : a === 2 ? y : x`). This rule does not.
- A repeated branch more than one level deep (`a ? x : b ? y : c ? x : z`) is not reported.

## When Not To Use It

Turn it off if you write the conditions out level by level for readability.
