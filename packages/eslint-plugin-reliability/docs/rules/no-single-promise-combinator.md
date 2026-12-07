---
title: no-single-promise-combinator
description: Disallow Promise.all, any or race over an array literal of one element.
tags: ['reliability', 'async', 'readability']
category: quality
autofix: false
---

> **Keywords:** no-single-promise-combinator, Promise.all single element, Promise.race one promise, ESLint rule, oxlint

<!-- @rule-summary -->

`await Promise.all([load()])` waits for exactly one promise, adds a tick, and wraps the result in an array. It reads as if it waited for several things, which is often a leftover from an edit that removed the others.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                                                                  |
| **Auto-Fix** | None                                                                                                                                                                 |
| **Category** | Reliability                                                                                                                                                          |
| **Same as**  | [`unicorn/no-single-promise-in-promise-methods`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-single-promise-in-promise-methods.md) |

## Examples

### ❌ Incorrect

```js
const [config] = await Promise.all([loadConfig()]);
await Promise.race([timeout]);
```

### ✅ Correct

```js
const config = await loadConfig();
await timeout;
```

## What is not reported

- `Promise.allSettled([p])`: it turns a rejection into a `{ status: 'rejected' }` result, which `await p` does not.
- A spread element (`Promise.all([...ps])`), which may hold any number of promises.

## When Not To Use It

Turn it off if `unicorn/no-single-promise-in-promise-methods` already runs on the same files.
