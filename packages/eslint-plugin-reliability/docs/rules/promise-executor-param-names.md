---
title: promise-executor-param-names
description: Enforce `resolve` and `reject` as the parameter names, in that order, of a `new Promise()` executor.
tags: ['reliability', 'promises']
category: quality
autofix: false
---

> **Keywords:** promise-executor-param-names, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

`new Promise((reject, resolve) => ...)` swaps the settlers: the body reads right and settles the wrong way. The rule reports an inline executor whose first parameter is a plain name other than `resolve` / `_resolve`, or whose second is a plain name other than `reject` / `_reject`.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                |
| ------------ | ---------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                    |
| **Auto-Fix** | No                                                                                                                     |
| **Category** | Reliability                                                                                                            |
| **Same as**  | [`promise/param-names`](https://github.com/eslint-community/eslint-plugin-promise/blob/main/docs/rules/param-names.md) |

## Examples

### ❌ Incorrect

```js
new Promise((yes, no) => {});
new Promise(function (reject, resolve) {});
new Promise((resolve, rej) => {});
```

### ✅ Correct

```js
new Promise((resolve, reject) => {});
new Promise((resolve, _reject) => {});
new Promise((_resolve) => {});
new Promise(() => {});
```

## What is not reported

- An executor passed by reference: `new Promise(executor)`.
- A destructured or default parameter: `({ a }, [b]) => {}`, `(a = 1) => {}`.
- A call with more than one argument, and a constructor that is not the global `Promise`.

## Options

This rule has no options.

## Known False Negatives

- Custom names: the upstream `resolvePattern` / `rejectPattern` options are not supported; the names are fixed.

## When Not To Use It

Turn it off if your codebase names the settlers differently on purpose (`ok`, `fail`) and a lint-wide convention outranks the `resolve` / `reject` one.
