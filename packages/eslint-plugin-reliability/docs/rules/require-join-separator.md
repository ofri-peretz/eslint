---
title: require-join-separator
description: Require the separator argument of `Array#join()`.
tags: ['reliability', 'arrays']
category: quality
autofix: true
---

> **Keywords:** require-join-separator, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

`list.join()` joins with a comma, which readers often take for no separator or a space. Naming the separator states the output. The rule reports `join()` with no arguments, and `Array.prototype.join.call(x)` with no separator, and the fix inserts `','`, which keeps the current output.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                                                  |
| **Auto-Fix** | Yes                                                                                                                                                  |
| **Category** | Reliability                                                                                                                                          |
| **Same as**  | [`unicorn/require-array-join-separator`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/require-array-join-separator.md) |

## Examples

### ❌ Incorrect

```js
const csv = row.join();
const text = Array.prototype.join.call(arrayLike);
```

### ✅ Correct

```js
const csv = row.join(',');
const text = Array.prototype.join.call(arrayLike, ', ');
```

## What is not reported

- A receiver the source proves is not an array, such as an object literal.
- `join.call` with a spread argument.

## Options

This rule has no options.

## Known False Negatives

- `Reflect.apply(Array.prototype.join, x, [])` is not reported.

## When Not To Use It

Turn it off if `unicorn/require-array-join-separator` already runs on the same files.
