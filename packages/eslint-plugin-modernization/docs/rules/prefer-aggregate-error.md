---
title: prefer-aggregate-error
description: 'Prefer `AggregateError` when throwing a collected array of errors.'
tags: ['modernization']
category: modernization
autofix: true
---

> **Keywords:** prefer-aggregate-error, ESLint rule, oxlint

<!-- @rule-summary -->

Prefer `AggregateError` when throwing a collected array of errors.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-modernization`](https://www.npmjs.com/package/eslint-plugin-modernization).

## Quick Summary

| Aspect       | Details                                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Warning (modern JavaScript)                                                                                                              |
| **Auto-Fix** | ✅ Fixable (message and options are kept)                                                                                                |
| **Category** | Modernization                                                                                                                            |
| **Same as**  | [`unicorn/prefer-aggregate-error`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-aggregate-error.md) |

## Rule Details

Prefer `AggregateError` when throwing a collected array of errors. It decides by the shape of the code only, and stays silent when the shape is not clear.

## Examples

### ❌ Incorrect

```ts
const errors: Error[] = collect();
if (errors.length > 0) {
  throw new Error('Validation failed.');
}
```

### ✅ Correct

```ts
const errors: Error[] = collect();
if (errors.length > 0) {
  throw new AggregateError(errors, 'Validation failed.');
}
```

## Options

This rule has no options.

## When Not To Use It

Turn it off if `unicorn/prefer-aggregate-error` already runs on the same files, or the target runtime has no `AggregateError` (before ES2021).

## Known False Negatives

- Arrays with no type annotation: the rule does not infer element types.
- Custom error subclasses, and arrays reached through another variable or property.
- Guards that are not a plain `.length` test, and any `if` with an `else`.
- `Promise.any` rejections and `throw Error(…)` called without `new`.
