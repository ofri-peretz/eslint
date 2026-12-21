---
title: custom-error-definition
description: 'Enforce a consistent shape for classes that extend `Error`.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** custom-error-definition, ESLint rule, oxlint

<!-- @rule-summary -->

Enforce a consistent shape for classes that extend `Error`.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| **Severity** | Low                                                                                                                                        |
| **Auto-Fix** | None                                                                                                                                       |
| **Category** | Conventions                                                                                                                                |
| **Same as**  | [`unicorn/custom-error-definition`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/custom-error-definition.md) |

## Examples

### ❌ Incorrect

```js
class Failure extends Error {}
```

### ✅ Correct

```js
class FailureError extends Error {
  name = 'FailureError';
}
```

## Options

This rule has no options.

## Known False Negatives

- `super()` called with an argument other than the message is not checked; only an empty `super()` next to a constructor parameter is reported (`passMessage`).
- Classes that do not extend a `*Error` identifier.
- Computed `name` values.
- Not checked, unlike the upstream rule: the constructor's message and options parameters.

## When Not To Use It

Turn it off if `unicorn/custom-error-definition` already runs on the same files.
