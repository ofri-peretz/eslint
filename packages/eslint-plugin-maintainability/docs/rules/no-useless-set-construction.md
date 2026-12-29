---
title: no-useless-set-construction
description: Disallow constructing a `Set` around `Set` methods
tags: ['maintainability', 'unnecessary-code']
category: quality
autofix: false
---

> **Keywords:** no-useless-set-construction, ESLint rule, oxlint

<!-- @rule-summary -->

`new Set(a.union(b))` wraps a set that is already new, and `a.union(new Set(b))` builds one the method did not need.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                                                            |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                                                |
| **Auto-Fix** | None                                                                                                                                               |
| **Category** | Maintainability                                                                                                                                    |
| **Same as**  | [`unicorn/no-useless-set-construction`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-set-construction.md) |

## Examples

### ❌ Incorrect

```js
const c = new Set(new Set(a).union(b));
```

### ✅ Correct

```js
const c = new Set(a).union(b);
```

## Options

This rule has no options.

## What is not reported

- Values that are not provably the global `Set` or `Map`.

## Known False Negatives

- A set whose type is neither annotated nor visible from a `const`.

## When Not To Use It

Turn it off where the team accepts this pattern on purpose.
