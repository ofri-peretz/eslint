---
title: prefer-promise-shorthand
description: 'Prefer `Promise.resolve()` / `Promise.reject()` over a `new Promise` that only settles once.'
tags: ['modernization']
category: modernization
autofix: true
---

> **Keywords:** prefer-promise-shorthand, ESLint rule, oxlint

<!-- @rule-summary -->

Prefer `Promise.resolve()` / `Promise.reject()` over a `new Promise` that only settles once.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-modernization`](https://www.npmjs.com/package/eslint-plugin-modernization).

## Quick Summary

| Aspect       | Details                                                                                            |
| ------------ | -------------------------------------------------------------------------------------------------- |
| **Severity** | Warning (modern JavaScript)                                                                        |
| **Auto-Fix** | 💡 Suggestion                                                                                      |
| **Category** | Modernization                                                                                      |
| **Same as**  | [`sonarjs/prefer-promise-shorthand`](https://sonarsource.github.io/rspec/#/rspec/S4634/javascript) |

## Examples

### ❌ Incorrect

```js
new Promise((resolve) => resolve(value));
```

### ✅ Correct

```js
Promise.resolve(value);
```

## Options

This rule has no options.

## Known False Negatives

- Executors that do other work, take extra arguments, spread, or are async.
- Arguments that read the executor's own parameters.

## When Not To Use It

Turn it off if `sonarjs/prefer-promise-shorthand` already runs on the same files.
