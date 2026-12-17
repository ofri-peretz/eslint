---
title: prefer-catch
description: Prefer `.catch()` to the second argument of `.then()` for handling errors.
tags: ['reliability', 'promises']
category: quality
autofix: true
---

> **Keywords:** prefer-catch, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

`p.then(onOk, onErr)` does not route an error thrown by `onOk` to `onErr`, so the handler pair reads like try/catch and is not one. `.catch(onErr)` says what it does. The rule reports a `.then()` call with two arguments. The fix rewrites `.then(null, fn)` and `.then(undefined, fn)` to `.catch(fn)`. A real first handler is left alone: splitting `.then(a, b)` into `.catch(b).then(a)` would run `a` after a recovered error, which changes behaviour. It is not in the recommended preset.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------ |
| **Severity** | Low                                                                                                                      |
| **Auto-Fix** | Yes (`.then(null, fn)` only)                                                                                             |
| **Category** | Reliability                                                                                                              |
| **Same as**  | [`promise/prefer-catch`](https://github.com/eslint-community/eslint-plugin-promise/blob/main/docs/rules/prefer-catch.md) |

## Examples

### ❌ Incorrect

```js
p.then(onOk, onErr);
p.then(null, onErr);
p.then(undefined, onErr);
```

### ✅ Correct

```js
p.then(onOk).catch(onErr);
p.catch(onErr);
p.then(onOk);
```

## What is not reported

- `.then()` with zero or one argument, `.catch()` and `.finally()`.
- A call with a spread argument: `p.then(a, ...rest)`.

## Options

This rule has no options.

## Known False Negatives

- The fix is skipped for a real first handler, a third argument, an optional call (`p.then?.(...)`) and a computed key.

## When Not To Use It

Turn it off if the two-argument form is deliberate: the handler must not see an error thrown by the success handler. The rule is off in the recommended preset.
