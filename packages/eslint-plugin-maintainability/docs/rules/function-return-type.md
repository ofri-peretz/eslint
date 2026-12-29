---
title: function-return-type
description: Require a function to always return the same type
tags: ['maintainability', 'types']
category: quality
autofix: false
---

> **Keywords:** function-return-type, ESLint rule, oxlint

<!-- @rule-summary -->

A function whose branches return different types. Needs type information.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------ |
| **Severity** | Low                                                                                                          |
| **Auto-Fix** | None                                                                                                         |
| **Category** | Maintainability                                                                                              |
| **Same as**  | [`sonarjs/function-return-type`](https://github.com/SonarSource/SonarJS/tree/master/packages/jsts/src/rules) |

## Examples

### ❌ Incorrect

```ts
function f(x: boolean) {
  return x ? 'a' : 1;
}
```

### ✅ Correct

```ts
function f(x: boolean) {
  return x ? 'a' : 'b';
}
```

## Options

This rule has no options.

## What is not reported

- `null` and `undefined`, `any`, `return this`, the `true | string` validator shape and a documented `@returns`.

## Known False Negatives

- Code linted without type information is not checked.

## When Not To Use It

Turn it off where the team accepts this pattern on purpose.
