---
title: no-impossible-length-comparison
description: Disallow comparing `.length` or `.size` with a number in a way that is always true or always false.
tags: ['reliability', 'arrays', 'logic']
category: quality
autofix: false
---

> **Keywords:** no-impossible-length-comparison, length check, negative length, size comparison, ESLint rule, oxlint

<!-- @rule-summary -->

`.length` and `.size` are never negative, so `arr.length < 0` is always false and `arr.length >= 0` is always true. The check was meant to be `=== 0` or `> 0`. The rule reports a comparison of `x.length` or `x.size` with a number literal whose result is fixed by that fact.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | High                                                                                                                                                       |
| **Auto-Fix** | None                                                                                                                                                       |
| **Category** | Reliability                                                                                                                                                |
| **Same as**  | [`unicorn/no-impossible-length-comparison`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-impossible-length-comparison.md) |

## Examples

### ❌ Incorrect

```js
if (items.length < 0) return;
if (set.size >= 0) render();
if (list.length === -1) {
}
```

### ✅ Correct

```js
if (items.length === 0) return;
if (set.size > 0) render();
if (list.length < 1) {
}
```

The number may be a literal (`-1`), a `Number`/`Math` constant (`-Number.EPSILON`), or a `const` bound to one (`const MIN = -1; a.length > MIN`). TypeScript wrappers (`a.length!`, `a.length as number`) are seen through.

## What is not reported

- A `length: number` field of a record type written inline or declared in the same file (`{ start: number; length: number }`). A type with `length` alone, a method, an index signature or a base type is still reported.
- `this.size` and `super.size`: a class may define its own `size`.
- Optional chains (`a?.length < 0`, `(a?.items).length < 0`), where the value may be `undefined`.
- An object literal binding (`const o = { length: -1 }; o.length < 0`): its `length` is whatever it says.
- A `.width`, `.height` or `.depth` check on the same object as an operand of an enclosing `&&` (`d.width && d.length < 0`): `length` is a dimension there, not a count.
- `.size` on a parameter or local that is not a `Map`/`Set` (`new Map()`, or a `Map<K, V>`/`Set<T>` annotation): it is a plain record whose numeric `size` field (a file size, a bubble size) may use a negative sentinel. `.size` on an undeclared name is still reported.
- A read that `typeof x.length === 'number'` or `Number.isInteger/isSafeInteger/isFinite(x.length)` guards in the same `&&` chain: it is a plain number field, not a collection length.
- A computed key that is not a static string (`a[k]`). `a['length']` is read like `a.length`.
- Comparisons with a `let`, a parameter, or any other value that can change.

## Options

This rule has no options.

## Known False Negatives

- `a.length === 0.5` is also impossible but not reported.

## When Not To Use It

Turn it off if `unicorn/no-impossible-length-comparison` already runs on the same files.
