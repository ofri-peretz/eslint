---
title: prefer-abort-signal-timeout
description: 'Prefer `AbortSignal.timeout(ms)` over an `AbortController` that only a `setTimeout` aborts.'
tags: ['modernization']
category: modernization
autofix: false
---

> **Keywords:** prefer-abort-signal-timeout, ESLint rule, oxlint

<!-- @rule-summary -->

Prefer `AbortSignal.timeout(ms)` over an `AbortController` that only a `setTimeout` aborts.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-modernization`](https://www.npmjs.com/package/eslint-plugin-modernization).

## Quick Summary

| Aspect       | Details                                                 |
| ------------ | ------------------------------------------------------- |
| **Severity** | Warning (modern JavaScript)                             |
| **Auto-Fix** | ❌ Report only                                          |
| **Category** | Modernization                                           |
| **Same as**  | Modern replacement for `AbortController` + `setTimeout` |

## Rule Details

Prefer `AbortSignal.timeout(ms)` over an `AbortController` that only a `setTimeout` aborts. The rule reports only; the rewrite changes the abort reason from `AbortError` to `TimeoutError` and removes the ability to cancel the timer, so it is left to you.

## Examples

### ❌ Incorrect

```js
const c = new AbortController();
setTimeout(() => c.abort(), 5000);
fetch(url, { signal: c.signal });
```

### ✅ Correct

```js
fetch(url, { signal: AbortSignal.timeout(5000) });
```

## Options

This rule has no options.

## When Not To Use It

Turn it off for runtimes without `AbortSignal.timeout` (before Node 17.3 / Safari 16), or when code depends on the `AbortError` reason.

## Known False Negatives

- The controller is aborted anywhere else, or passed on whole (only `c.signal` reads are allowed).
- The timer handle is kept (`const t = setTimeout(...)`), since it may be cleared.
- `abort(reason)` with an explicit reason: `AbortSignal.timeout` aborts with a `TimeoutError`.
- The timer and the controller sit in different blocks.
