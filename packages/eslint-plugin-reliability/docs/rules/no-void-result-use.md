---
title: no-void-result-use
description: Disallow using the result of a local function that never returns a value.
tags: ['reliability', 'logic']
category: quality
autofix: false
---

> **Keywords:** no-void-result-use, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

A function with a block body and no `return <value>` always gives back `undefined`. Assigning that result, passing it on, testing it or reading a member of it is a bug: the author expected a value. The rule reports a call to such a local function when its result is consumed.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                |
| ------------ | ------------------------------------------------------------------------------------------------------ |
| **Severity** | Medium                                                                                                 |
| **Auto-Fix** | No                                                                                                     |
| **Category** | Reliability                                                                                            |
| **Same as**  | [`sonarjs/no-use-of-empty-return-value`](https://sonarsource.github.io/rspec/#/rspec/S3699/javascript) |

## Examples

### ❌ Incorrect

```js
function save(user) {
  db.write(user);
}
const saved = save(user);
if (save(user)) retry();
log(save(user));
```

### ✅ Correct

```js
function save(user) {
  return db.write(user);
}
const saved = save(user);
save(user);
```

## What is not reported

- The call as a statement, or forwarded with `return save()`.
- Async and generator functions, and arrows with an expression body.
- Optional calls, and functions that return a value on any path (a `return` inside a nested function does not count).

## Options

This rule has no options.

## Known False Negatives

- Only functions declared in the same file are followed: an imported function is not read.
- A `declare function` has no body and is skipped.

## When Not To Use It

Turn it off if `sonarjs/no-use-of-empty-return-value` already runs on the same files.
