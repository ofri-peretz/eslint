---
title: no-useless-iterator-to-array
description: Disallow .toArray() on an iterator where an iterable is accepted.
tags: ['maintainability', 'unnecessary-code']
category: quality
autofix: false
---

> **Keywords:** no-useless-iterator-to-array, ESLint rule, oxlint

<!-- @rule-summary -->

`new Set(it.toArray())`, `[...it.toArray()]`, `for (const x of it.toArray())` and `yield* it.toArray()` copy an iterator into an array only to iterate the array again. The receiver must be provably an iterator.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                                                  |
| **Auto-Fix** | None                                                                                                                                                 |
| **Category** | Maintainability                                                                                                                                      |
| **Same as**  | [`unicorn/no-useless-iterator-to-array`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-iterator-to-array.md) |

## Examples

### ❌ Incorrect

```js
new Set([1, 2].values().toArray());
for (const x of Iterator.from(src).map(f).toArray()) {
}
const all = [...new Map().keys().toArray()];
```

### ✅ Correct

```js
new Set([1, 2].values());
for (const x of Iterator.from(src).map(f)) {
}
const all = [...new Map().keys()];
```

## Options

This rule has no options.

## What is not reported

- `toArray()` on variables, members or call results: it may be a user method, or an array.
- `toArray()` with arguments, optional `?.toArray()` calls.
- A shadowed `Iterator`, `Set` or `Map`.
- Object spreads (`{...it.toArray()}` has different keys).

## Known False Negatives

- `Array.from(it.toArray())`, `Object.fromEntries(it.toArray())` and `Promise.all(it.toArray())` are not reported.
- `const it = a.values(); it.toArray()` is not reported: variables are never proven iterators.
- Iterating the iterator directly is lazy, so a side-effecting iterator runs in a different order: review the fix.

## When Not To Use It

Turn it off if you materialize iterators on purpose to snapshot their values.
