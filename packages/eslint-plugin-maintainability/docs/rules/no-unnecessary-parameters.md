---
title: no-unnecessary-parameters
description: Disallow a parameter that receives the same literal at every call of a local function.
tags: ['maintainability', 'dead-code']
category: quality
autofix: false
---

> **Keywords:** no-unnecessary-parameters, constant parameter, dead parameter, ESLint rule, oxlint

<!-- @rule-summary -->

A parameter that every call fills with the same literal, or never fills at all, is a constant in disguise. The rule reports it for a function whose every call it can see: a non-exported `function` declaration or `const` arrow or function expression that is only ever called directly.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                                               |
| **Auto-Fix** | None                                                                                                                                              |
| **Category** | Maintainability                                                                                                                                   |
| **Same as**  | [`unicorn/no-unnecessary-parameters`](https://github.com/sindresorhus/eslint-plugin-unicorn) (narrower: no defaults, no negative numbers, no fix) |

## Examples

### ❌ Incorrect

```js
function format(value, locale) {
  return value.toLocaleString(locale);
}
format(a, 'en-US');
format(b, 'en-US');
```

### ✅ Correct

```js
function format(value) {
  return value.toLocaleString('en-US');
}
format(a);
format(b);
```

## Options

| Option             | Type            | Default | Meaning                                    |
| ------------------ | --------------- | ------- | ------------------------------------------ |
| `minimumCallCount` | integer, `>= 1` | `2`     | Calls needed before a parameter is judged. |

## What is not reported

The rule needs to see every call, so it reports nothing when the function:

- is exported, passed as a value, assigned again, used as a constructor, or reached through `f.call`, `f?.()`, a type assertion or `typeof f`;
- calls itself;
- is a top-level function of a script (global scope);
- reads `arguments`, has a TypeScript `this` parameter, or returns a type predicate;
- lives in a file that calls `eval`.

A parameter is only judged when it is a plain identifier (no default, rest or destructuring), when no call spreads into it, and when every call passes the same static value: a string, number, bigint, boolean, `null` or `undefined`. A negative number is a unary expression and is not static here.

## Known False Negatives

- Functions that are exported, or passed to another function, are never judged even if every visible call agrees.
- Calls through an alias (`const g = f; g(1)`) make `f` escape.
- Object and array literals, `-1`, and identifiers bound to constants count as non-static.
- A parameter with a default that every call omits or sets to the same value (unicorn's `always-default`) is not examined.
- Methods and class members are not examined.

## When Not To Use It

Turn it off where a function signature is kept for symmetry with sibling functions, such as handlers registered under one interface.
