---
title: no-nonstandard-promise-method
description: Disallow a non-standard `Promise` static or prototype method, which only a library or polyfill provides.
tags: ['reliability', 'promises']
category: quality
autofix: false
---

> **Keywords:** no-nonstandard-promise-method, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

`Promise.done()`, `Promise.prototype.fail` and the like exist only in a userland library or a polyfill, so the code breaks on a runtime that has the native `Promise` alone. The rule reports a `Promise.<name>` that is not a standard static (`all`, `allSettled`, `any`, `race`, `reject`, `resolve`, `try`, `withResolvers`, plus `prototype`, `name`, `length`), and a `Promise.prototype.<name>` that is not `then`, `catch`, `finally` or `constructor`. It is not in the recommended preset: code that runs on Bluebird or a polyfill on purpose turns it off.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                            |
| ------------ | ------------------------------------------------------------------------------------------------------------------ |
| **Severity** | Medium                                                                                                             |
| **Auto-Fix** | No                                                                                                                 |
| **Category** | Reliability                                                                                                        |
| **Same as**  | [`promise/spec-only`](https://github.com/eslint-community/eslint-plugin-promise/blob/main/docs/rules/spec-only.md) |

## Examples

### ❌ Incorrect

```js
Promise.done(work);
const fail = Promise.prototype.fail;
Promise['map'](list, fn);
```

### ✅ Correct

```js
Promise.all([a, b]);
Promise.withResolvers();
const then = Promise.prototype.then;
Promise[method]();
```

## What is not reported

- A computed key that is not a string: `Promise[method]`, `Promise.prototype[a + b]`.
- A member of any object other than the global `Promise`.
- Standard function properties `name` and `length`, and `Promise.prototype.constructor`.

## Options

This rule has no options.

## Known False Negatives

- Options: the upstream `allowedMethods` option is not supported. Turn the rule off where a library method is intended.

## When Not To Use It

Turn it off in projects that use Bluebird, Q or a polyfill that adds methods to the global `Promise`. The rule is off in the recommended preset.
