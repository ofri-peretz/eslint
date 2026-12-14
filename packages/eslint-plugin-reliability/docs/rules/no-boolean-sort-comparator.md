---
title: no-boolean-sort-comparator
description: Disallow a `sort` / `toSorted` comparator that returns a boolean instead of a number.
tags: ['reliability', 'arrays', 'logic']
category: quality
autofix: false
---

> **Keywords:** no-boolean-sort-comparator, sort, comparator, toSorted, boolean, ESLint rule, oxlint

<!-- @rule-summary -->

`Array#sort` expects a comparator that returns a negative number, zero or a positive number. `(a, b) => a > b` returns `true` or `false`, which `sort` reads as 1 or 0 and never as "less than", so the result depends on the engine and is usually wrong. The rule reports a `.sort` or `.toSorted` comparator that can only return a boolean.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Severity** | High                                                                                                                                             |
| **Auto-Fix** | No                                                                                                                                               |
| **Category** | Reliability                                                                                                                                      |
| **Same as**  | [`unicorn/no-boolean-sort-comparator`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-boolean-sort-comparator.md) |

## Examples

### ❌ Incorrect

```js
items.sort((a, b) => a > b);
items.toSorted(function (a, b) {
  return a.name < b.name;
});
values.sort(Number.isNaN);
const byFlag = (a, b) => a.on && !b.on;
rows.sort(byFlag);
```

### ✅ Correct

```js
items.sort((a, b) => a - b);
items.toSorted((a, b) => a.name.localeCompare(b.name));
rows.sort((a, b) => (a.on === b.on ? 0 : a.on ? -1 : 1));
```

## What is not reported

- Comparators with several `return` statements and no `boolean` return type.
- `async` and generator functions.
- Receivers that are certainly not arrays: an object literal, a function, `new Set()`, or a `const` bound to one of those.
- A spread first argument (`arr.sort(...args)`) or a computed method name held in a variable.
- A global predicate that a local binding shadows.

## Options

This rule has no options.

## Known False Negatives

- Return types declared only in JSDoc (`@returns {boolean}`) are not read.
- Without type information, a comparator that calls an imported boolean function is not followed.

## When Not To Use It

Turn it off if `unicorn/no-boolean-sort-comparator` already runs on the same files.
