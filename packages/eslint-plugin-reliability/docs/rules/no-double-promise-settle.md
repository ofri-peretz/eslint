---
title: no-double-promise-settle
description: Disallow settling a promise twice inside its executor.
tags: ['reliability', 'async', 'logic']
category: quality
autofix: false
---

> **Keywords:** no-double-promise-settle, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

Once `resolve` or `reject` has run, every later call is a silent no-op. A second call on a path that falls through usually means a missing `return` after an early settle. The rule reports the second call in an inline `new Promise((resolve, reject) => ...)` executor.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                               |
| ------------ | ----------------------------------------------------------------------------------------------------- |
| **Severity** | Medium                                                                                                |
| **Auto-Fix** | No                                                                                                    |
| **Category** | Reliability                                                                                           |
| **Same as**  | [`unicorn/no-multiple-promise-resolver-calls`](https://github.com/sindresorhus/eslint-plugin-unicorn) |

## Examples

### ❌ Incorrect

```js
new Promise((resolve, reject) => {
  if (failed) reject(err);
  resolve(value);
});
```

### ✅ Correct

```js
new Promise((resolve, reject) => {
  if (failed) return reject(err);
  resolve(value);
});
```

## What is not reported

- Calls in exclusive branches, or after a `return` or `throw`.
- A resolver that is reassigned.
- An executor passed by reference (`new Promise(run)`).

## Options

This rule has no options.

## Known False Negatives

- Calls inside loops, `try`, `switch` or nested callbacks (`setTimeout(() => resolve())`) are not followed.

## When Not To Use It

Turn it off if `unicorn/no-multiple-promise-resolver-calls` already runs on the same files.
