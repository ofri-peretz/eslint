---
title: prefer-array-flat-map
description: 'Prefer `.flatMap(…)` over `.map(…).flat()`.'
tags: ['modernization']
category: modernization
autofix: true
---

> **Keywords:** prefer-array-flat-map, ESLint rule, oxlint

<!-- @rule-summary -->

Prefer `.flatMap(…)` over `.map(…).flat()`.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-modernization`](https://www.npmjs.com/package/eslint-plugin-modernization).

## Quick Summary

| Aspect       | Details                                                                                                                                |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Warning (modern JavaScript)                                                                                                            |
| **Auto-Fix** | ✅ Fixable when the call chain has no comments                                                                                         |
| **Category** | Modernization                                                                                                                          |
| **Same as**  | [`unicorn/prefer-array-flat-map`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-array-flat-map.md) |

## Rule Details

Prefer `.flatMap(fn)` over `.map(fn).flat()` and `.map(fn).flat(1)`. It decides by the shape of the code only, and stays silent when the shape is not clear.

## Examples

### ❌ Incorrect

```js
const a = xs.map((x) => [x, x]).flat();
const b = xs.map(f).flat(1);
```

### ✅ Correct

```js
const a = xs.flatMap((x) => [x, x]);
```

## Options

This rule has no options.

## When Not To Use It

Turn it off if `unicorn/prefer-array-flat-map` already runs on the same files, or when `.map` is not an array method in your code.

## Known False Negatives

- `.filter(p).flatMap(...)` conditional-array patterns.
- `.map(fn).flat(2)` and deeper flattening, which `flatMap` does not do.
- `React.Children.map(...)` is skipped on purpose: it is not an array method.
