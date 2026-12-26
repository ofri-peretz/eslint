---
title: no-ignored-array-this-argument
description: Disallow a `thisArg` passed together with an arrow-function callback on an array method.
tags: ['reliability', 'arrays']
category: quality
autofix: false
---

> **Keywords:** no-ignored-array-this-argument, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

An arrow function has no `this` of its own, so the `thisArg` of `map`, `filter`, `forEach` and the other array methods is silently ignored. The rule reports the extra argument when the receiver is proven to be an array.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                                |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Severity** | Medium                                                                                                                                                 |
| **Auto-Fix** | No                                                                                                                                                     |
| **Category** | Reliability                                                                                                                                            |
| **Same as**  | [`unicorn/no-array-method-this-argument`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-array-method-this-argument.md) |

## Examples

### ❌ Incorrect

```ts
items.forEach((item) => {
  this.add(item);
}, this);
```

### ✅ Correct

```ts
items.forEach((item) => {
  this.add(item);
});
```

## What is not reported

- A `function` callback, which reads `thisArg`.
- A receiver the source does not prove to be an array: an observable, a lodash-style helper.

## Options

This rule has no options.

## Known False Negatives

- A `thisArg` with a `function` callback that never reads `this` is not reported.

## When Not To Use It

Turn it off if `unicorn/no-array-method-this-argument` already runs on the same files.
