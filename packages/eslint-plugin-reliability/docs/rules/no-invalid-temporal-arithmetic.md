---
title: no-invalid-temporal-arithmetic
description: Disallow `Temporal` arithmetic that always throws
tags: ['reliability', 'platform-apis']
category: quality
autofix: false
---

> **Keywords:** no-invalid-temporal-arithmetic, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

Disallow `Temporal` arithmetic that always throws.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                                  |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Medium                                                                                                                                                   |
| **Auto-Fix** | No                                                                                                                                                       |
| **Category** | Reliability                                                                                                                                              |
| **Same as**  | [`unicorn/no-invalid-temporal-arithmetic`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-invalid-temporal-arithmetic.md) |

## Examples

### ❌ Incorrect

```js
Temporal.Now.instant().add({ days: 1 });
duration.total('months');
```

### ✅ Correct

```js
Temporal.Now.instant().add({ hours: 24 });
```

## What is not reported

- A receiver not proven to be a `Temporal` object, and durations or options the source does not prove.

## Options

This rule has no options.

## Known False Negatives

- A generic method call on a type parameter in a `.js` file.

## When Not To Use It

Turn it off if `unicorn/no-invalid-temporal-arithmetic` already runs on the same files.
