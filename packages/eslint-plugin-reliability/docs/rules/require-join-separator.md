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
- A comma split that is trimmed and joined back: `s.split(',').map((t) => t.trim()).join()`.
- A result that only a regex literal with `\b` reads (`/\bfoo\b/.test(words.join())`, also through a `const`): the comma separates the words.

## Options

This rule has no options.

## Known False Negatives

- `Reflect.apply(Array.prototype.join, x, [])` is not reported.

## When Not To Use It

Turn it off if `unicorn/require-array-join-separator` already runs on the same files.
