---
title: no-float-equality
description: Disallow comparing a floating-point value for equality, where binary rounding makes the result unreliable.
tags: ['reliability', 'numbers']
category: quality
autofix: false
---

> **Keywords:** no-float-equality, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

`0.1 + 0.2 === 0.3` is `false`: most decimal fractions have no exact binary form, so a computed value rarely equals the literal it should. The rule reports `===`, `!==`, `==`, `!=`, a `switch` case, a pair of range comparisons that collapse to equality (`x <= v && x >= v`), and the equality matchers of test runners (`expect(a).toBe(b)`, `assert.strictEqual(a, b)`, chai, Cypress `should('equal', b)`), when either side is provably a float. A side is a float when it is a literal with no exact binary form (`0.3`, `1e-7`), a quotient that is not exact (`1 / 3`), arithmetic that involves one, or a `const` that holds one. Integers, exact fractions (`0.5`, `1.25`, `3 / 2`) and values the rule cannot prove are never reported.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------- |
| **Severity** | Medium                                                                                               |
| **Auto-Fix** | No                                                                                                   |
| **Category** | Reliability                                                                                          |
| **Same as**  | [`sonarjs/no-floating-point-equality`](https://sonarsource.github.io/rspec/#/rspec/S1244/javascript) |

## Examples

### ❌ Incorrect

```js
if (total === 0.3) {
}
if (average <= 1.1 && average >= 1.1) {
}
expect(0.1 + 0.2).toBe(0.3);
```

### ✅ Correct

```js
if (Math.abs(total - 0.3) < Number.EPSILON) {
}
if (count === 3) {
}
if (ratio === 0.5) {
} // exact in binary
expect(0.1 + 0.2).toBeCloseTo(0.3);
```

## What is not reported

- Integers, hexadecimal, binary and octal literals, `BigInt`, and literals with an exact binary form (`0.5`, `0.25`, `1.0`, `1e3`).
- Arithmetic of literals that lands on an integer (`1000 * 1.2` is not exact, but `(3 / 2) * 2` is).
- Comparisons where neither side is provably a float (`a === b`, `x === y()`).
- `toBeCloseTo`, `closeTo`, and ordering comparisons (`<`, `>`).
- A local function named `expect`, or one imported from a module that is not a test runner.

## Options

This rule has no options.

## When Not To Use It

Turn it off in code that compares floats that were parsed from the same text and never computed (a lookup of a price list by its printed value); there equality is exact. The rule is on as a warning in the recommended preset.

## Known False Negatives

- A float that reaches the comparison through a function result, a property or a parameter is not provable without types; only literals, arithmetic of literals and `const` bindings are followed.
- `let` bindings are not followed: they may be reassigned.
- Matchers on a wrapper the rule cannot resolve to a known test runner are not recognised.
