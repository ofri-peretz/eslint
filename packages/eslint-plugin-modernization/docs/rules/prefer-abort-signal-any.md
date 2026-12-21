---
title: prefer-abort-signal-any
description: 'Prefer `AbortSignal.any([...])` over an `AbortController` aborted by the `abort` listeners of several signals.'
tags: ['modernization']
category: modernization
autofix: false
---

> **Keywords:** prefer-abort-signal-any, ESLint rule, oxlint

<!-- @rule-summary -->

Prefer `AbortSignal.any([...])` over an `AbortController` aborted by the `abort` listeners of several signals.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-modernization`](https://www.npmjs.com/package/eslint-plugin-modernization).

## Quick Summary

| Aspect       | Details                                                 |
| ------------ | ------------------------------------------------------- |
| **Severity** | Warning (modern JavaScript)                             |
| **Auto-Fix** | ❌ Report only                                          |
| **Category** | Modernization                                           |
| **Same as**  | Modern replacement for hand-forwarded `abort` listeners |

## Rule Details

Prefer `AbortSignal.any([...])` over an `AbortController` aborted by the `abort` listeners of several signals. The rule reports only; the controller's signal may already be shared with other code, so the rewrite is left to you.

## Examples

### ❌ Incorrect

```js
const c = new AbortController();
a.addEventListener('abort', () => c.abort());
b.addEventListener('abort', () => c.abort());
fetch(url, { signal: c.signal });
```

### ✅ Correct

```js
fetch(url, { signal: AbortSignal.any([a, b]) });
```

## Options

This rule has no options.

## When Not To Use It

Turn it off for runtimes without `AbortSignal.any` (before Node 20.3 / Safari 17.4).

## Known False Negatives

- Only one signal is forwarded (nothing to combine).
- Listeners that do more than abort, or pass options other than `once`.
- The controller is aborted elsewhere or passed on whole.
- Forwarding written with `onabort =` or through helper functions.
