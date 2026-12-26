---
title: no-useless-recursion
description: Disallow a function that returns a call to itself, which a loop expresses without stack growth.
tags: ['maintainability', 'unnecessary-code']
category: quality
autofix: false
---

> **Keywords:** no-useless-recursion, ESLint rule, oxlint

<!-- @rule-summary -->

`function f(n) { return f(n - 1); }` calls itself in tail position. A loop does the same without growing the call stack. Only named functions whose callee resolves to their own binding are reported.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| **Severity** | Low                                                                                                                                  |
| **Auto-Fix** | None                                                                                                                                 |
| **Category** | Maintainability                                                                                                                      |
| **Same as**  | [`unicorn/no-useless-recursion`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-recursion.md) |

## Examples

### ❌ Incorrect

```js
function gcd(a, b) {
  if (b === 0) return a;
  return gcd(b, a % b);
}
```

### ✅ Correct

```js
function gcd(a, b) {
  while (b !== 0) [a, b] = [b, a % b];
  return a;
}
```

## Options

This rule has no options.

## What is not reported

- Arrow functions, anonymous function expressions and methods: they have no own name.
- Generators, and returns inside a `try`/`catch`/`finally` block.
- Returns after a `using` or `await using` declaration (the call runs before disposal).
- Callees that are shadowed by a parameter or local with the same name, member calls (`this.f(x)`) and optional calls.
- `return n * f(n - 1)` and `return await f(n)`: they are not tail calls.

## Known False Negatives

- Mutual recursion (`f` returns `g(...)`, `g` returns `f(...)`) is not reported.
- Recursion in methods and arrow functions assigned to variables is not reported.
- Tail calls in an expression position (`cond ? f(1) : f(2)` returned) are not reported.

## When Not To Use It

Turn it off for code that uses recursion for clarity, or on engines with tail-call elimination.
