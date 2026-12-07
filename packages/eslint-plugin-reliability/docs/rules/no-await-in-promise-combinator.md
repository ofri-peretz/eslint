---
title: no-await-in-promise-combinator
description: Disallow awaiting an element of the array passed to Promise.all, allSettled, any or race.
tags: ['reliability', 'performance', 'async', 'ai-generated-code']
category: quality
autofix: false
---

> **Keywords:** no-await-in-promise-combinator, await in Promise.all, serial promises, concurrency, ESLint rule, oxlint

<!-- @rule-summary -->

`Promise.all([await a(), await b()])` awaits `a()` to the end before `b()` starts, so the two run one after another. The combinator then receives plain values and does nothing.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                            |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Medium (the concurrency the code asks for never happens)                                                                                           |
| **Auto-Fix** | None                                                                                                                                               |
| **Category** | Reliability                                                                                                                                        |
| **Same as**  | [`unicorn/no-await-in-promise-methods`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-await-in-promise-methods.md) |

## Examples

### ❌ Incorrect

```js
const [user, orders] = await Promise.all([
  await getUser(id),
  await getOrders(id),
]);
```

### ✅ Correct

```js
const [user, orders] = await Promise.all([getUser(id), getOrders(id)]);
```

## What is not reported

- An `await` inside a callback that builds an element (`xs.map(async (x) => await f(x))`): that callback returns a promise.
- An array built elsewhere and passed by name; the rule reads only an array literal written in the call.

## When Not To Use It

Turn it off if `unicorn/no-await-in-promise-methods` already runs on the same files.
