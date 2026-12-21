---
title: function-name
description: 'Enforce a naming format on functions and methods (camelCase by default).'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** function-name, ESLint rule, oxlint

<!-- @rule-summary -->

Enforce a naming format on functions and methods (camelCase by default).
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                                                                                |
| ------------ | -------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                    |
| **Auto-Fix** | None                                                                                   |
| **Category** | Conventions                                                                            |
| **Same as**  | [`sonarjs/function-name`](https://sonarsource.github.io/rspec/#/rspec/S100/javascript) |

## Examples

### ❌ Incorrect

```js
function My_Fn() {}
const o = { Do_it() {} };
```

### ✅ Correct

```js
function myFn() {}
const o = { doIt() {} };
```

## Options

`format` (string, default `^[_a-z][a-zA-Z0-9]*$`) is the regular expression a function or method name must match. Constructors are skipped.

## Known False Negatives

- Functions named through a computed key.
- Functions assigned to an existing name (`obj.Name = function () {}`).

## When Not To Use It

Turn it off if your team names factory functions in PascalCase and does not want to set `format`.
