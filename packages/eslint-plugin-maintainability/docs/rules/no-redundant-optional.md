---
title: no-redundant-optional
description: Disallow `undefined` in the type of an optional property
tags: ['maintainability', 'types']
category: quality
autofix: false
---

> **Keywords:** no-redundant-optional, ESLint rule, oxlint

<!-- @rule-summary -->

`a?: T | undefined` says "may be undefined" twice.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                       |
| ------------ | ------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                           |
| **Auto-Fix** | None                                                                                                          |
| **Category** | Maintainability                                                                                               |
| **Same as**  | [`sonarjs/no-redundant-optional`](https://github.com/SonarSource/SonarJS/tree/master/packages/jsts/src/rules) |

## Examples

### ❌ Incorrect

```ts
interface A {
  a?: string | undefined;
}
```

### ✅ Correct

```ts
interface A {
  a?: string;
}
```

## Options

This rule has no options.

## What is not reported

- Projects with `exactOptionalPropertyTypes`, where the two differ.

## Known False Negatives

- `undefined` hidden behind a type alias.

## When Not To Use It

Turn it off where the team accepts this pattern on purpose.
