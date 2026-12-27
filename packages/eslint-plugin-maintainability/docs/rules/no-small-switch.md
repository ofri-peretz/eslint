---
title: no-small-switch
description: Disallow `switch` statements with too few cases
tags: ['maintainability', 'readability']
category: quality
autofix: false
---

> **Keywords:** no-small-switch, ESLint rule, oxlint

<!-- @rule-summary -->

A `switch` with too few clauses reads better as `if`.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                     |
| **Auto-Fix** | None                                                                                                    |
| **Category** | Maintainability                                                                                         |
| **Same as**  | [`sonarjs/no-small-switch`](https://github.com/SonarSource/SonarJS/tree/master/packages/jsts/src/rules) |

## Examples

### ❌ Incorrect

```js
switch (x) {
  case 1:
    one();
    break;
  default:
    other();
}
```

### ✅ Correct

```js
if (x === 1) one();
else other();
```

## Options

This rule has no options.

## What is not reported

- A `default` that performs an exhaustiveness check.

## Known False Negatives

- Switches padded with empty cases.

## When Not To Use It

Turn it off where the team accepts this pattern on purpose.
