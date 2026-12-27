---
title: prefer-array-from-async
description: 'Prefer `Array.fromAsync()` over collecting a `for await` loop into an array by hand.'
tags: ['modernization']
category: modernization
autofix: false
---

> **Keywords:** prefer-array-from-async, ESLint rule, oxlint

<!-- @rule-summary -->

Prefer `Array.fromAsync()` over collecting a `for await` loop into an array by hand.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-modernization`](https://www.npmjs.com/package/eslint-plugin-modernization).

## Quick Summary

| Aspect       | Details                                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| **Severity** | Warning (modern JavaScript)                                                                                                                |
| **Auto-Fix** | Report only                                                                                                                                |
| **Category** | Modernization                                                                                                                              |
| **Same as**  | [`unicorn/prefer-array-from-async`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-array-from-async.md) |

## Rule Details

Prefer `await Array.fromAsync(iterable)` over declaring an empty array and pushing to it from a `for await` loop. It decides by the shape of the code only, and stays silent when the shape is not clear.

## Examples

### ❌ Incorrect

```js
const out = [];
for await (const x of stream) out.push(x);
```

### ✅ Correct

```js
const out = await Array.fromAsync(stream);
```

## Options

This rule has no options.

## When Not To Use It

Turn it off when you target a runtime without `Array.fromAsync` (before Node 22), or when the loop must also run side effects (the rule already stays silent then).

## Known False Negatives

- A synchronous `for…of` that pushes an awaited value (the iterable is not async).
- Loops that also `break`, `continue` or do other work.
- Arrays declared with `let` or not directly before the loop.
