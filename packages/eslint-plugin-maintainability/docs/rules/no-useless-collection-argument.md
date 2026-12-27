---
title: no-useless-collection-argument
description: Disallow an empty or nullish argument to new Set(), new Map(), new WeakSet() and new WeakMap().
tags: ['maintainability', 'unnecessary-code']
category: quality
autofix: false
---

> **Keywords:** no-useless-collection-argument, ESLint rule, oxlint

<!-- @rule-summary -->

`new Set([])`, `new Map(null)` and `new Set(x ?? [])` pass an argument that makes the same collection as no argument. Only global constructors are checked.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                                                                  |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                                                      |
| **Auto-Fix** | None                                                                                                                                                     |
| **Category** | Maintainability                                                                                                                                          |
| **Same as**  | [`unicorn/no-useless-collection-argument`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-collection-argument.md) |

## Examples

### ❌ Incorrect

```js
new Set([]);
new Map(null);
new Set(undefined);
new Set('');
new Set(items ?? []);
```

### ✅ Correct

```js
new Set();
new Map();
new Set(items);
```

## Options

This rule has no options.

## What is not reported

- Non-global (shadowed or imported) `Set`, `Map`, `WeakSet` or `WeakMap`.
- A non-empty literal, a variable, a call, or a spread argument.
- `new Set(x ?? [])` is kept for `WeakSet`, where the empty fallback is not accepted the same way.
- More than one argument.

## Known False Negatives

- `new Set(EMPTY)` where `EMPTY` is an empty array constant is not reported.
- `new Set(x || [])` is not reported: `||` also replaces falsy non-nullish values such as `0`.

## When Not To Use It

Turn it off if an explicit empty argument documents the element type or is generated code.
