---
title: no-unnecessary-slice-end
description: Disallow .length or Infinity as the end argument of slice() on a builtin array or string.
tags: ['maintainability', 'redundancy']
category: quality
autofix: false
---

> **Keywords:** no-unnecessary-slice-end, slice, Infinity, length, ESLint rule, oxlint

<!-- @rule-summary -->

`items.slice(1, items.length)` and `items.slice(1, Infinity)` slice to the end, which leaving the `end` argument out already does. The rule reports an `end` of `Infinity`, `Number.POSITIVE_INFINITY`, or the length of the same variable, but only when the receiver is provably a builtin array or string.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                                                     |
| **Auto-Fix** | None                                                                                                                                                    |
| **Category** | Maintainability                                                                                                                                         |
| **Same as**  | [`unicorn/no-unnecessary-slice-end`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-unnecessary-slice-end.md) (narrower) |

## Examples

### ❌ Incorrect

```js
const items = [1, 2, 3];
items.slice(1, items.length);
items.slice(1, Infinity);
items.slice(1, Number.POSITIVE_INFINITY);
```

### ✅ Correct

```js
const items = [1, 2, 3];
items.slice(1);
```

## Options

This rule has no options.

## How the receiver is proven

`slice` is also a method of user classes, `Blob` and `Buffer`, with other meanings, so the rule reports only when the receiver is shown to be a builtin array or string:

- an array, string or template literal, `Array.from(…)`, `Array.of(…)`, `Object.keys/values/entries(…)`, `String(…)` (global, not shadowed);
- the result of `map`, `filter`, `slice`, `concat`, `flat`, `flatMap`, `toSorted`, `toReversed`, `join`, `trim`, `split`, `toLowerCase` and a few more, called on a proven receiver;
- a `const` initialised with one of those, or a binding annotated `string` or `T[]`;
- any of the above wrapped in `as`, `!` or `satisfies`.

## What is not reported

- A receiver that is not proven: a parameter without an annotation, `this.items`, a call of an unknown function, a `let`.
- `Infinity` or `Number` that is shadowed by a local binding.
- `a?.slice(…)`, `a.slice?.(…)`, `a[method](…)`, spread arguments.
- `a.slice(f(), a.length)`: the first argument could reassign `a` before `.length` is read.

## Known False Negatives

- `this.items.slice(1, this.items.length)` is not reported: the receiver is not provably an array.
- An `Array<string>` annotation is not read; `string[]` is.
- `a.slice(-1, a.length)` is not reported: only a literal or an identifier is accepted as the start.
- `a.slice(1, a?.length)` and `a.slice(1, Infinity as number)` are not reported.

## When Not To Use It

Turn it off if the code base spells the end explicitly for readability.
