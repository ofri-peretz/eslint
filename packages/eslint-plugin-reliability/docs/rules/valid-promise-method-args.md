---
title: valid-promise-method-args
description: Require the number of arguments a Promise static or instance method accepts.
tags: ['reliability', 'promises']
category: quality
autofix: false
---

> **Keywords:** valid-promise-method-args, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

A Promise method called with the wrong number of arguments does not throw: the extra argument is ignored, and a missing handler passes the result straight through. `p.then()` handles nothing, `p.catch(a, b)` never calls `b`, `Promise.all(a, b)` never reads `b`. The rule reports by argument count: `Promise.resolve` / `Promise.reject` take 0 or 1, `.then` takes 1 or 2, and `Promise.all` / `allSettled` / `any` / `race`, `.catch` and `.finally` take exactly 1.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------ |
| **Severity** | Medium                                                                                                                   |
| **Auto-Fix** | No                                                                                                                       |
| **Category** | Reliability                                                                                                              |
| **Same as**  | [`promise/valid-params`](https://github.com/eslint-community/eslint-plugin-promise/blob/main/docs/rules/valid-params.md) |

## Examples

### ❌ Incorrect

```js
Promise.resolve(a, b);
Promise.all(first, second);
fetchUser().then();
fetchUser().catch(onError, onOther);
fetchUser().finally();
```

### ✅ Correct

```js
Promise.resolve(a);
Promise.all([first, second]);
fetchUser().then(onOk, onError);
fetchUser().catch(onError).catch(onOther);
```

## What is not reported

- A call with a spread argument (`p.then(...handlers)`): its count is unknown.
- `Promise.withResolvers()` and `Promise.try()`, which take no fixed count.
- `resolve`, `reject`, `all`, `allSettled`, `any` and `race` on any object other than the global `Promise`.
- A computed method name that is not a string.

## Options

This rule has no options.

## Known False Negatives

- `then`, `catch` and `finally` are matched by name on any object, so a non-promise `then(a, b, c)` is reported too, and a Bluebird `catch(ErrorClass, handler)` is reported.
- Options: the upstream `exclude` option is not supported.

## When Not To Use It

Turn it off if your promise library takes extra arguments on purpose, such as Bluebird's filtered `catch(ErrorClass, handler)`.
