---
title: require-then-return
description: Require a `.then()` callback to return a value or throw on every path, so the next link of the chain gets one.
tags: ['reliability', 'promises']
category: quality
autofix: false
---

> **Keywords:** require-then-return, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

A `.then()` callback that can finish without a `return` or `throw` hands `undefined` to the next link of the chain, which is usually a forgotten `return` of the inner promise. The rule reports an inline function passed as the first argument of `.then()` when some path through its block body ends without `return`, `throw`, `process.exit()` or `process.abort()`.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Medium                                                                                                                     |
| **Auto-Fix** | No                                                                                                                         |
| **Category** | Reliability                                                                                                                |
| **Same as**  | [`promise/always-return`](https://github.com/eslint-community/eslint-plugin-promise/blob/main/docs/rules/always-return.md) |

## Examples

### ❌ Incorrect

```js
p.then((user) => {
  save(user);
});
p.then((user) => {
  if (user) {
    return user.id;
  }
});
```

### ✅ Correct

```js
p.then((user) => {
  return save(user);
});
p.then((user) => {
  if (!user) {
    throw new Error('no user');
  }
  return user.id;
});
p.then((user) => user.id);
```

## What is not reported

- A callback with an expression body (`x => x`), which returns by definition.
- A function that is not an inline function argument (`p.then(handler)`), or a callback in the second position (`p.then(null, onError)`).
- A callback whose every path returns, throws, calls `process.exit()` / `process.abort()`, or loops forever (`while (true)`, `for (;;)`) without breaking out.
- A last callback of a chain that only assigns to `globalThis` (`p.then((x) => { globalThis.x = x; })`), since nothing follows it.
- A bare `return;`, which counts as returning.

## Options

This rule has no options. `ignoreAssignmentVariable` and `ignoreLastCallback` are not supported; only the built-in `globalThis` exemption applies. One report is made per callback, where the upstream rule reports once per path that falls through.

## Known False Negatives

- A loop with a condition, a `switch` without a `default`, or a `try` is treated as able to finish, so a callback that returns only from inside one is reported.
- Only the first argument of `.then()` is checked.

## When Not To Use It

Turn it off if `promise/always-return` already runs on the same files, or if your code mostly uses `async`/`await`.
