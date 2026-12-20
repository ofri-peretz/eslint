---
title: no-redundant-boolean-literal
description: Disallow boolean literals in comparisons, logical expressions and negations that add nothing.
tags: ['maintainability', 'readability']
category: quality
autofix: false
---

> **Keywords:** no-redundant-boolean-literal, x == true, boolean literal, redundant boolean, ESLint rule, oxlint

<!-- @rule-summary -->

`x == true`, `x && true`, `false || x` and `!true` say nothing a plain condition would not. The rule reports the literal. `x || false` is reported only in a condition (an `if` test or a ternary test), where only truthiness matters. Strict comparison (`===`) keeps its type check and is not reported.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                        |
| ------------ | ---------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                            |
| **Auto-Fix** | None                                                                                           |
| **Category** | Maintainability                                                                                |
| **Same as**  | [`sonarjs/no-redundant-boolean`](https://sonarsource.github.io/rspec/#/rspec/S1125/javascript) |

## Examples

### ❌ Incorrect

```js
if (isReady == true) start();
const on = flag && true;
const off = !false;
```

### ✅ Correct

```js
if (isReady) start();
const on = flag;
const off = true;
```

## What is not reported

- `===` and `!==` comparisons, which also check the type.
- `x || false` and `x || true` used as a value.
- `??` expressions.

## Options

This rule has no options.

## Known False Negatives

- Booleans reached through a variable or a constant (`const T = true; x == T`) are not followed.

## When Not To Use It

Turn it off if `sonarjs/no-redundant-boolean` already runs on the same files.
