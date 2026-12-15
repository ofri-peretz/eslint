---
title: no-async-finally-callback
description: Disallow an async function as a `Promise#finally()` callback, whose rejection replaces the original result.
tags: ['reliability', 'promises']
category: quality
autofix: false
---

> **Keywords:** no-async-finally-callback, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

`promise.finally(async () => { ... })` waits for the callback's promise, and if that callback rejects, its rejection replaces the original result: a successful request becomes a failure thrown by cleanup code. The rule reports an async function passed to `.finally()`, inline or through a local function or `const`.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Medium                                                                                                                                       |
| **Auto-Fix** | No                                                                                                                                           |
| **Category** | Reliability                                                                                                                                  |
| **Same as**  | [`unicorn/no-async-promise-finally`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-async-promise-finally.md) |

## Examples

### ❌ Incorrect

```js
request().finally(async () => {
  await connection.close();
});
async function cleanup() {}
request().finally(cleanup);
```

### ✅ Correct

```js
try {
  await request();
} finally {
  await connection.close();
}
request().finally(() => spinner.stop());
```

## What is not reported

- An async generator function, which `.finally()` does not await.
- A parameter or an unresolved identifier.

## Options

This rule has no options.

## Known False Negatives

- A callback imported from another module is not followed.

## When Not To Use It

Turn it off if `unicorn/no-async-promise-finally` already runs on the same files.
