---
title: no-unnecessary-default-arguments
description: Disallow passing trailing arguments that equal the default parameter values.
tags: ['maintainability', 'unnecessary-code']
category: quality
autofix: false
---

> **Keywords:** no-unnecessary-default-arguments, ESLint rule, oxlint

<!-- @rule-summary -->

`f(1, 'x')` where `function f(a = 1, b = 'x')` passes the defaults again. Only trailing arguments are reported, for function declarations in the same file, and only when both the default and the argument are literals.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Severity** | Low                                                                                                                                                          |
| **Auto-Fix** | None                                                                                                                                                         |
| **Category** | Maintainability                                                                                                                                              |
| **Same as**  | [`unicorn/no-unnecessary-default-arguments`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-unnecessary-default-arguments.md) |

## Examples

### ❌ Incorrect

```js
function f(a = 1, b = 'x') {}
f(2, 'x');
```

### ✅ Correct

```js
function f(a = 1, b = 'x') {}
f(2);
```

## Options

This rule has no options.

## What is not reported

- Arguments that differ from their default, or that are not literals.
- Arguments after a position with no default.
- Extra arguments beyond the declared parameters.
- Calls whose callee is reassigned or declared more than once.
- Calls with a spread argument.

## Known False Negatives

- Functions bound to a `const` or passed in from another module are not checked; only function declarations in the same file are.
- Destructured parameter defaults (`function f({ a } = {})`) are not checked.

## When Not To Use It

Turn it off where a function reads `arguments.length`: removing trailing arguments changes that count. Unicorn's `no-unnecessary-default-arguments` covers destructured options and type-aware cases that this rule skips.
