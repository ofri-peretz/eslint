---
title: no-useless-intersection
description: Disallow intersection members that change nothing
tags: ['maintainability', 'types']
category: quality
autofix: false
---

> **Keywords:** no-useless-intersection, ESLint rule, oxlint

<!-- @rule-summary -->

An intersection with `any` or `never` is just that; one with `null`, `undefined`, `void` or an empty interface adds no member.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                         |
| ------------ | --------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                             |
| **Auto-Fix** | None                                                                                                            |
| **Category** | Maintainability                                                                                                 |
| **Same as**  | [`sonarjs/no-useless-intersection`](https://github.com/SonarSource/SonarJS/tree/master/packages/jsts/src/rules) |

## Examples

### ❌ Incorrect

```ts
type A = string & any;
```

### ✅ Correct

```ts
type A = string;
```

## Options

This rule has no options.

## What is not reported

- Generic and mapped siblings.

## Known False Negatives

- Named types are only resolved with type information.

## When Not To Use It

Turn it off where the team accepts this pattern on purpose.
