---
title: no-invalid-argument-count
description: 'Disallow calling a function with a number of arguments it does not take'
tags: ['reliability', 'calls']
category: quality
autofix: false
---

> **Keywords:** no-invalid-argument-count, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

Extra arguments are silently ignored and missing ones become `undefined`. Built-ins are checked against their arity; functions in the same file are checked for extra arguments.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                        |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | MEDIUM                                                                                                                                         |
| **Auto-Fix** | No                                                                                                                                             |
| **Category** | Quality                                                                                                                                        |
| **Same as**  | [`unicorn/no-invalid-argument-count`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-invalid-argument-count.md) |

## Examples

### ❌ Incorrect

```ts
Math.abs(a, b);
parseInt();
function greet(name) {}
greet(first, last);
```

### ✅ Correct

```ts
Math.abs(a);
parseInt(value, 10);
greet(`${first} ${last}`);
```

## What is not reported

- Too few arguments to your own functions.
- Functions with a rest parameter or `arguments`, TypeScript overloads, and types other than a function type, a type alias of one or `typeof name`. An assertion or annotation is the contract that gets counted.
- Shadowed built-ins, and spreads that could still fit.

## Options

This rule has no options.

## Known False Negatives

Methods on instances, and imported functions (TypeScript checks those).

## When Not To Use It

A TypeScript project with `checkJs` already gets most of this from `tsc`.
