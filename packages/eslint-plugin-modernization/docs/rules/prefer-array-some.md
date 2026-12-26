---
title: prefer-array-some
description: 'Prefer `.some()` over `.filter().length`, `.findIndex() !== -1` and `.find() !== undefined` when checking that an element exists.'
tags: ['modernization']
category: modernization
autofix: true
---

> **Keywords:** prefer-array-some, ESLint rule, oxlint

<!-- @rule-summary -->

Prefer `.some()` over `.filter().length`, `.findIndex() !== -1` and `.find() !== undefined` when checking that an element exists.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-modernization`](https://www.npmjs.com/package/eslint-plugin-modernization).

## Quick Summary

| Aspect       | Details                                                                                                                        |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| **Severity** | Warning (modern JavaScript)                                                                                                    |
| **Auto-Fix** | ✅ Fixable when the callback is pure and inline and there are no comments                                                      |
| **Category** | Modernization                                                                                                                  |
| **Same as**  | [`unicorn/prefer-array-some`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-array-some.md) |

## Rule Details

Prefer `.some(fn)` over `.filter(fn).length > 0`, `.findIndex(fn) !== -1` and `.find(fn) !== undefined`. A bare truthiness test of `.find(fn)` is not reported: elements can themselves be falsy. It decides by the shape of the code only, and stays silent when the shape is not clear.

## Examples

### ❌ Incorrect

```js
const a = xs.filter((x) => x > 1).length > 0;
const b = xs.findIndex((x) => x > 1) !== -1;
const c = xs.find((x) => x > 1) !== undefined;
```

### ✅ Correct

```js
const a = xs.some((x) => x > 1);
```

## Options

This rule has no options.

## When Not To Use It

Turn it off if `unicorn/prefer-array-some` already runs on the same files.

## Known False Negatives

- `if (xs.find(f))`: skipped on purpose, because an element that is itself falsy would make the two differ.
- `xs.indexOf(v) !== -1` (use `.includes()`; see `prefer-includes`).
- `xs.filter(f).length` stored in a variable and compared later.
