---
title: no-finally-callback-return
description: Disallow returning a plain value from a `Promise#finally()` callback, since the value is discarded.
tags: ['reliability', 'promises']
category: quality
autofix: false
---

> **Keywords:** no-finally-callback-return, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

The value a `.finally()` callback returns is thrown away: the promise keeps the result or rejection it already had, so a `return 2` there reads as if it changed the outcome and never does. The rule reports a `return` of a plain value (a literal, template, object, array, function, or an arithmetic, comparison or logical expression of such) inside an inline `.finally()` callback.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Medium                                                                                                                                   |
| **Auto-Fix** | No                                                                                                                                       |
| **Category** | Reliability                                                                                                                              |
| **Same as**  | [`promise/no-return-in-finally`](https://github.com/eslint-community/eslint-plugin-promise/blob/main/docs/rules/no-return-in-finally.md) |

## Examples

### ❌ Incorrect

```js
p.finally(() => {
  return 2;
});
p.finally(function () {
  if (failed) return { ok: false };
});
```

### ✅ Correct

```js
p.finally(() => {
  cleanup();
});
p.finally(() => {
  return cleanup();
});
p.then(() => 2);
```

## What is not reported

- A bare `return;`.
- A returned call, `await`, variable or member (`return cleanup()`): `.finally()` waits for a returned promise, which is a legitimate way to delay settling.
- A logical or conditional expression with a non-plain branch.
- A `return` inside a function nested in the callback, and an expression-bodied arrow (`() => 2`).
- A callback that is not written inline.

## Options

This rule has no options. The upstream rule reports any `return` statement, including `return;` and `return cleanup()`; this rule reports only plain values, which can never matter.

## Known False Negatives

- A returned variable that holds a plain value is not reported.

## When Not To Use It

Turn it off if `promise/no-return-in-finally` already runs on the same files.
