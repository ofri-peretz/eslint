---
title: no-array-push-result
description: Disallow using the result of `Array#push()` / `Array#unshift()`, which is the new length, not the array.
tags: ['reliability', 'arrays']
category: quality
autofix: false
---

> **Keywords:** no-array-push-result, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

`push` and `unshift` return the new length, not the array. `reduce((acc, x) => acc.push(x), [])` hands a number to the next step, and `return list.push(item)` returns a count where callers expect the list. The rule reports a `push` or `unshift` call with arguments whose result is used.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| **Severity** | Medium                                                                                                                               |
| **Auto-Fix** | No                                                                                                                                   |
| **Category** | Reliability                                                                                                                          |
| **Same as**  | [`unicorn/no-return-array-push`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-return-array-push.md) |

## Examples

### ❌ Incorrect

```js
const all = items.reduce((acc, x) => acc.push(x), []);
function add(list, item) {
  return list.push(item);
}
```

### ✅ Correct

```js
const all = items.reduce((acc, x) => {
  acc.push(x);
  return acc;
}, []);
function add(list, item) {
  list.push(item);
  return list;
}
```

## What is not reported

- A discarded result: a statement or `void list.push(x)`.
- A result whose member is read, as in `router.push('/a').catch(f)`.
- `stream.push`, `router.push`, `this.push`, `this.$router.push` and `process.stdout.push`, which are not `Array#push`, unless the receiver is a literal array.
- A result an iterator drops: an arrow body or `return` in a `.forEach` callback, a `deepForEach`-style helper, or a two-argument lodash `forEach(list, fn)`.
- A result compared with a number literal, such as `scans.push(scan) === 1`: the length is what the code wants.
- A receiver the source proves is not an array, such as an object literal or `new Set()`.

## Options

This rule has no options.

## Known False Negatives

- A custom `push` method on another class that returns a value is not told apart; it is reported.

## When Not To Use It

Turn it off if `unicorn/no-return-array-push` already runs on the same files.
