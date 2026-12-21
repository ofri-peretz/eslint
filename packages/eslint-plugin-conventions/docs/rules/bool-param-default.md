---
title: bool-param-default
description: 'Give an optional boolean parameter a default value.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** bool-param-default, ESLint rule, oxlint

<!-- @rule-summary -->

Give an optional boolean parameter a default value.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                          |
| **Auto-Fix** | None                                                                                         |
| **Category** | Conventions                                                                                  |
| **Same as**  | [`sonarjs/bool-param-default`](https://sonarsource.github.io/rspec/#/rspec/S4798/javascript) |

## Examples

### ❌ Incorrect

```js
function f(flag?: boolean) {}
const g = (flag?: boolean) => flag;
```

### ✅ Correct

```js
function f(flag = false) {}
const g = (flag: boolean) => flag;
```

## Options

This rule has no options. It reports a `?` parameter annotated `boolean` on a function that has a body. `flag?: boolean | undefined` and overload signatures are left alone.

## Known False Negatives

- Optional boolean properties and destructured parameters.

## When Not To Use It

Turn it off in code where `undefined` is a deliberate third state, and name it so.
