---
title: prefer-type-guard
description: 'Prefer a type predicate (`x is T`) over `boolean` for a function that only tests the type of its parameter.'
tags: ['modernization']
category: modernization
autofix: false
---

> **Keywords:** prefer-type-guard, type predicate, ESLint rule, TypeScript

<!-- @rule-summary -->

Prefer a type predicate (`x is T`) over `boolean` for a function that only tests the type of its parameter.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-modernization`](https://www.npmjs.com/package/eslint-plugin-modernization).

## Quick Summary

| Aspect       | Details                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------- |
| **Severity** | Suggestion (modern TypeScript)                                                              |
| **Auto-Fix** | None (the predicate type must be assignable to the parameter type, which needs type info)   |
| **Category** | Modernization                                                                               |
| **Same as**  | [`sonarjs/prefer-type-guard`](https://sonarsource.github.io/rspec/#/rspec/S4322/javascript) |

## Rule Details

Reports a function (declaration, expression, arrow or method) when all of these hold:

- its return type is annotated `boolean`;
- it is not `async` or a generator;
- its whole body is one returned expression (an arrow's expression body counts);
- that expression is a single type test of one of its own required, plain-identifier parameters: `typeof p === 'string'` (either side, `==` or `===`, a valid `typeof` result), `p instanceof C`, or `Array.isArray(p)` with the built-in `Array`.

The decision is structural. Nothing is read from names.

## Examples

### ❌ Incorrect

```ts
function isString(x: unknown): boolean {
  return typeof x === 'string';
}

const isError = (e: unknown): boolean => e instanceof Error;
```

### ✅ Correct

```ts
function isString(x: unknown): x is string {
  return typeof x === 'string';
}

const isError = (e: unknown): e is Error => e instanceof Error;
```

## Options

This rule has no options.

## When Not To Use It

Turn it off if `sonarjs/prefer-type-guard` already runs on the same files, or in plain JavaScript (the rule only looks at a `boolean` return annotation, so it is silent there).

## Known False Negatives

- Compound tests (`typeof x === 'object' && x !== null`), negated tests (`typeof x !== 'string'`), and property tests (`x.kind === 'a'`): a predicate for them needs a type the rule cannot name.
- A function with no return annotation (its inferred `boolean` is not looked at).
- Functions with more than the single `return`.
- Destructured, optional and rest parameters.
