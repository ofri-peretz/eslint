---
title: id-match
description: 'Require every declared identifier to match a format.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** id-match, ESLint rule, oxlint

<!-- @rule-summary -->

Require every declared identifier to match a format.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------ |
| **Severity** | Low                                                                                                          |
| **Auto-Fix** | None                                                                                                         |
| **Category** | Conventions                                                                                                  |
| **Same as**  | [`unicorn/id-match`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/id-match.md) |

## Examples

### ❌ Incorrect

```js
const _hidden = 1;
function my_fn() {}
```

### ✅ Correct

```js
const hidden = 1;
function myFn() {}
```

## Options

`format` (string, default `^[A-Za-z$][A-Za-z0-9$]*$`) is the regular expression every declared name must match. `properties` (boolean, default `false`) also checks object and class property names and `o.x =` assignment targets.

## Known False Negatives

- Names the scope manager does not declare (implicit globals).
- Property names written with a computed key.

## When Not To Use It

Turn it off if `function-name`, `variable-name` and `class-name` already cover every declaration kind you use.
