---
title: no-callback-in-promise
description: Disallow calling a Node-style `callback`, `cb`, `next` or `done` from inside a promise chain.
tags: ['reliability', 'promises']
category: quality
autofix: false
---

> **Keywords:** no-callback-in-promise, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

Mixing a Node-style callback into a promise chain makes errors flow two ways: a throw inside the callback becomes a rejection, and the same chain's `.catch()` may call the callback a second time. The rule reports a `.then()` / `.catch()` handed a bare `callback`, `cb`, `next` or `done`, and a call to one of those names inside a `.then()` / `.catch()` callback.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Medium                                                                                                                                       |
| **Auto-Fix** | No                                                                                                                                           |
| **Category** | Reliability                                                                                                                                  |
| **Same as**  | [`promise/no-callback-in-promise`](https://github.com/eslint-community/eslint-plugin-promise/blob/main/docs/rules/no-callback-in-promise.md) |

## Examples

### ❌ Incorrect

```js
p.then(cb);
p.then((data) => callback(null, data)).catch((err) => callback(err));
```

### ✅ Correct

```js
p.then(handle);
setTimeout(() => cb(), 0);
p.then((data) => {
  process.nextTick(() => callback(null, data));
});
```

## What is not reported

- A call to `callback` / `cb` / `next` / `done` outside a `.then()` / `.catch()` callback.
- A call made inside a function passed to `setTimeout`, `setImmediate`, `requestAnimationFrame` or `nextTick`, which runs outside the chain.
- A `.finally()` handler, and a method that merely shares the name (`obj.cb()`).

## Options

| Option                | Type       | Default                           | Description                                                                                                     |
| --------------------- | ---------- | --------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `ignoreTestFiles`     | `boolean`  | `true`                            | Skip test files, where `.then(() => done()).catch(done)` is how Mocha and tape tests finish.                    |
| `callbackNames`       | `string[]` | `["callback","cb","next","done"]` | Names of a Node-style callback, matched exactly. Replaces the default.                                          |
| `middlewareNextNames` | `string[]` | `["next"]`                        | Callback names a middleware may forward an error to with `.catch(next)`, matched exactly. Replaces the default. |

The `exceptions` and `timeoutsErr` options are not supported; the defaults apply.

## Known False Negatives

- Names other than `callback`, `cb`, `next` and `done` are not recognised unless `callbackNames` lists them.

## When Not To Use It

Turn it off if `promise/no-callback-in-promise` already runs on the same files.
