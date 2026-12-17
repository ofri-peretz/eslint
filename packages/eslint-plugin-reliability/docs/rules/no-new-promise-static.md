---
title: no-new-promise-static
description: Disallow calling `new` on a Promise static method, which throws a TypeError.
tags: ['reliability', 'promises']
category: quality
autofix: true
---

> **Keywords:** no-new-promise-static, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

`new Promise.resolve(x)` uses a static method as a constructor: it throws `TypeError: Promise.resolve is not a constructor` the first time it runs. The rule reports `new Promise.<static>(...)` for `all`, `allSettled`, `any`, `race`, `reject`, `resolve`, `try` and `withResolvers`, and the fix drops the `new`.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                      |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | High                                                                                                                         |
| **Auto-Fix** | Yes                                                                                                                          |
| **Category** | Reliability                                                                                                                  |
| **Same as**  | [`promise/no-new-statics`](https://github.com/eslint-community/eslint-plugin-promise/blob/main/docs/rules/no-new-statics.md) |

## Examples

### ❌ Incorrect

```js
const done = new Promise.resolve(value);
const all = new Promise.all([a, b]);
```

### ✅ Correct

```js
const done = Promise.resolve(value);
const all = Promise.all([a, b]);
const p = new Promise((resolve) => resolve(value));
```

## What is not reported

- `new Promise(executor)`: the constructor itself.
- `Promise.resolve()` and the other statics called without `new`.
- `new SomeClass.resolve()`: only the global `Promise` is checked.
- `new Promise.Foo()` or `new Promise[key]()`: not a known static.

## Options

This rule has no options.

## Known False Negatives

- The fix is skipped when the call has no argument list (`new Promise.resolve`) or the callee is parenthesised (`new (Promise.resolve)()`): those need a person to decide.

## When Not To Use It

Do not turn it off; the code it flags cannot work.
