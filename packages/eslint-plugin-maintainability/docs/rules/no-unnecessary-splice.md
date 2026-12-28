---
title: no-unnecessary-splice
description: Disallow Array#splice() when shift, unshift, pop, push or nothing at all does the same.
tags: ['maintainability', 'redundancy']
category: quality
autofix: false
---

> **Keywords:** no-unnecessary-splice, splice, shift, unshift, pop, push, ESLint rule, oxlint

<!-- @rule-summary -->

`splice(0, 1)` is `shift()`, `splice(0, 0, x)` is `unshift(x)`, `splice(-1, 1)` is `pop()`, `splice(a.length, 0, x)` is `push(x)`, `splice(0)` empties the array and `splice()` does nothing. The rule reports these only when the receiver is provably a builtin array.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                                               |
| **Auto-Fix** | None                                                                                                                                              |
| **Category** | Maintainability                                                                                                                                   |
| **Same as**  | [`unicorn/no-unnecessary-splice`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-unnecessary-splice.md) (narrower) |

## Examples

### ❌ Incorrect

```js
const items = [1, 2, 3];
items.splice(0, 1);
items.splice(-1, 1);
items.splice(0, 0, 'a', 'b');
items.splice(items.length, 0, 'a');
items.splice(0);
items.splice();
```

### ✅ Correct

```js
const items = [1, 2, 3];
items.shift();
items.pop();
items.unshift('a', 'b');
items.push('a');
items.length = 0;
```

## Options

This rule has no options.

## What is not reported

- A receiver that is not proven to be a builtin array: a parameter without an annotation, `this.items`, a class instance with its own `splice`, a `let`. See `no-unnecessary-slice-end` for the proof rules.
- Any call except the no-op whose result is used: `const x = a.splice(0, 1)` returns the removed element, `shift()` returns it too, but `splice` returns an array.
- `push` with an item that is not a literal or identifier (`a.splice(a.length, 0, f())`): `f` could change the array before or after the length is read.
- Spread as the first or second argument, `a?.splice()`, `a.splice?.()`, `a[method]()`.
- `splice(0n, 0)`: a BigInt start throws, so it is not a no-op.

## Known False Negatives

- `splice(1, 0, x)` (insert in the middle) has no simpler form and is never reported, as intended.
- `this.items.splice(0, 1)` is not reported: the receiver is not provably an array.
- `splice(0, 1)` whose result is used, or `splice(a.length - 1, 1)` on an `Array<T>` annotation, are not reported.
- Counts spelled as constants (`const N = 0; a.splice(i, N)`) are not evaluated.

## When Not To Use It

Turn it off if the code base prefers one uniform `splice` call shape.
