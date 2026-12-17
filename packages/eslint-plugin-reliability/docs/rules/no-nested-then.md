---
title: no-nested-then
description: Disallow starting a `.then()` or `.catch()` inside the callback of another, which rebuilds the callback pyramid.
tags: ['reliability', 'promises']
category: quality
autofix: false
---

> **Keywords:** no-nested-then, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

A `.then()` or `.catch()` started inside the callback of another `.then()` or `.catch()` rebuilds the nested-callback pyramid that promises were meant to flatten. The rule reports the inner `.then` / `.catch` unless one of its arguments uses a parameter or a local variable of the enclosing callback, because then it cannot be moved out without restructuring.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                  |
| **Auto-Fix** | No                                                                                                                   |
| **Category** | Reliability                                                                                                          |
| **Same as**  | [`promise/no-nesting`](https://github.com/eslint-community/eslint-plugin-promise/blob/main/docs/rules/no-nesting.md) |

## Examples

### ❌ Incorrect

```js
getUser().then((user) => {
  getOrders().then((orders) => {
    render(orders);
  });
});
```

### ✅ Correct

```js
getUser()
  .then(() => getOrders())
  .then((orders) => render(orders));
getUser().then((user) => {
  return getOrders(user.id).then((orders) => render(user, orders));
});
```

## What is not reported

- A `.then()` / `.catch()` outside any `.then()` / `.catch()` callback.
- A nested call with an argument that reads a parameter or a local variable declared at the top of the closest enclosing callback (`user` above), which the flat form cannot reach.
- A `.finally()` call, and a `.then()` inside the callback of a method that is not `.then()` / `.catch()`.

## Options

This rule has no options. Matches `promise/no-nesting`.

## Known False Negatives

- Only the closest enclosing `.then()` / `.catch()` callback is considered, and only its own parameters and top-level locals count as shared variables.

## When Not To Use It

Turn it off if `promise/no-nesting` already runs on the same files.
