---
title: no-useless-spread
description: Disallow spreads that only build a throwaway copy
tags: ['maintainability', 'unnecessary-code']
category: quality
autofix: false
---

> **Keywords:** no-useless-spread, ESLint rule, oxlint

<!-- @rule-summary -->

A spread that only builds a copy nobody keeps, or `new Set(...x)`, which passes only the first item of `x`.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                                        |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| **Severity** | Low                                                                                                                            |
| **Auto-Fix** | None                                                                                                                           |
| **Category** | Maintainability                                                                                                                |
| **Same as**  | [`unicorn/no-useless-spread`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-spread.md) |

## Examples

### ❌ Incorrect

```js
const a = [...[1, 2], 3];
foo(new Set([...list]));
```

### ✅ Correct

```js
const a = [1, 2, 3];
foo(new Set(list));
```

## Options

This rule has no options.

## What is not reported

- `for (x of [...set])` when the loop body touches `set`: the copy keeps the iteration stable.
- Object spreads of a literal with `__proto__` or a method using `super`.

## Known False Negatives

- Conditional spreads into `push`, and copies of typed arrays.

## When Not To Use It

Turn it off where the team accepts this pattern on purpose.
