---
title: prefer-array-find
description: 'Prefer `.find(…)` over the first element of `.filter(…)`.'
tags: ['modernization']
category: modernization
autofix: true
---

> **Keywords:** prefer-array-find, ESLint rule, oxlint

<!-- @rule-summary -->

Prefer `.find(…)` over the first element of `.filter(…)`.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-modernization`](https://www.npmjs.com/package/eslint-plugin-modernization).

## Quick Summary

| Aspect       | Details                                                                                                                        |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| **Severity** | Warning (modern JavaScript)                                                                                                    |
| **Auto-Fix** | ✅ Fixable when the callback is inline and has no calls, assignments, `await` or `yield`; otherwise report only                |
| **Category** | Modernization                                                                                                                  |
| **Same as**  | [`unicorn/prefer-array-find`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-array-find.md) |

## Rule Details

Prefer `.find(…)` over the first element of `.filter(…)`. It decides by the shape of the code only, and stays silent when the shape is not clear.

## Examples

### ❌ Incorrect

```js
const item = items.filter((x) => x.ok)[0];
const first = items.filter((x) => x.ok).shift();
const [one] = items.filter((x) => x.ok);
```

### ✅ Correct

```js
const item = items.find((x) => x.ok);
```

## Options

This rule has no options.

## When Not To Use It

Turn it off if `unicorn/prefer-array-find` already runs on the same files, or when `.filter` is not an array method in your code (for example a custom collection).

## Known False Negatives

- The last element (`.at(-1)`, `.pop()`), which needs `findLast`.
- `.filter` with a second argument, a spread argument or an optional call.
- An element read assigned to, deleted or updated.
- Multi-element destructuring such as `const [a, b] = …`.
