---
title: no-return-type-any
description: Disallow an `any` return type when the returned type is known
tags: ['maintainability', 'types']
category: quality
autofix: false
---

> **Keywords:** no-return-type-any, ESLint rule, oxlint

<!-- @rule-summary -->

A function declared `: any` whose every return is the same primitive. Needs type information.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                        |
| **Auto-Fix** | None                                                                                                       |
| **Category** | Maintainability                                                                                            |
| **Same as**  | [`sonarjs/no-return-type-any`](https://github.com/SonarSource/SonarJS/tree/master/packages/jsts/src/rules) |

## Examples

### ❌ Incorrect

```ts
function f(): any {
  return 'a';
}
```

### ✅ Correct

```ts
function f(): string {
  return 'a';
}
```

## Options

This rule has no options.

## What is not reported

- Returns of mixed or non-primitive types.

## Known False Negatives

- Code linted without type information is not checked.

## When Not To Use It

Turn it off where the team accepts this pattern on purpose.
