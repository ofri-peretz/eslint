---
title: unused-import
description: Disallow imports that are never used
tags: ['maintainability', 'unused']
category: quality
autofix: false
---

> **Keywords:** unused-import, ESLint rule, oxlint

<!-- @rule-summary -->

An import binding nothing reads: not as a value, a type, a JSX name or a JSDoc `{@link}`.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                               |
| ------------ | ----------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                   |
| **Auto-Fix** | None                                                                                                  |
| **Category** | Maintainability                                                                                       |
| **Same as**  | [`sonarjs/unused-import`](https://github.com/SonarSource/SonarJS/tree/master/packages/jsts/src/rules) |

## Examples

### ❌ Incorrect

```js
import { a, b } from 'm';
a();
```

### ✅ Correct

```js
import { a } from 'm';
a();
```

## Options

This rule has no options.

## What is not reported

- `React` and a `@jsx` pragma factory. Another classic-runtime factory, such as
  Preact's `h`, has to be declared (`@jsx h`, or the parser's `jsxPragma`); under
  the automatic runtime the import really is unused.

## Known False Negatives

- A name mentioned only in a `{@link}` tag counts as used.

## When Not To Use It

Turn it off where the team accepts this pattern on purpose.
