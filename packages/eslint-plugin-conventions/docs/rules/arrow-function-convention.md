---
title: arrow-function-convention
description: 'Arrow functions use parentheses around a single parameter and braces around the body, as configured.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** arrow-function-convention, ESLint rule, oxlint

<!-- @rule-summary -->

Arrow functions use parentheses around a single parameter and braces around the body, as configured.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                                                                                             |
| ------------ | --------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                 |
| **Auto-Fix** | None                                                                                                |
| **Category** | Conventions                                                                                         |
| **Same as**  | [`sonarjs/arrow-function-convention`](https://sonarsource.github.io/rspec/#/rspec/S3524/javascript) |

## Examples

### ❌ Incorrect

```js
const f = (x) => {
  return x;
};
const g = (y) => y; // with requireParameterParentheses: false
```

### ✅ Correct

```js
const f = (x) => x;
const g = (y) => y;
```

## Options

`requireParameterParentheses` (boolean, default `false`) requires `(x) =>` instead of `x =>`. `requireBodyBraces` (boolean, default `false`) requires `{ return … }` instead of an expression body. A single-statement `{ return x; }` body is reported only when braces are not required; a multi-statement body is never reported. A parameter with a type annotation, a default or a type parameter always needs parentheses and is skipped.

## Known False Negatives

- Arrow functions with a destructured or rest parameter (parentheses are mandatory).

## When Not To Use It

Turn it off if Prettier already enforces the same style (`arrowParens`).
