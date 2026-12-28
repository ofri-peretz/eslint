---
title: no-unused-iterator-helper
description: Disallow calling a lazy iterator helper and discarding the iterator it returns.
tags: ['maintainability', 'correctness']
category: quality
autofix: false
---

> **Keywords:** no-unused-iterator-helper, Iterator.prototype.map, filter, take, drop, lazy, ESLint rule, oxlint

<!-- @rule-summary -->

`Iterator.from(xs).map(f);` as a statement never calls `f`: iterator helpers are lazy and nothing consumes the result. The rule reports `map`, `filter`, `flatMap`, `take` and `drop` statements whose receiver is provably a builtin iterator.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                                                                   |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                                                       |
| **Auto-Fix** | None                                                                                                                                                      |
| **Category** | Maintainability                                                                                                                                           |
| **Same as**  | [`unicorn/no-unused-iterator-helper`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-unused-iterator-helper.md) (narrower) |

## Examples

### ❌ Incorrect

```js
Iterator.from(xs).map(log);
items.values().filter(isOdd);
items.entries().take(2);
```

### ✅ Correct

```js
Iterator.from(xs).forEach(log);
const odd = items.values().filter(isOdd).toArray();
for (const [i, x] of items.entries().take(2)) use(i, x);
```

## Options

This rule has no options.

## What is not reported

- A receiver that is not proven to be a builtin iterator. `Array#map` is eager and is covered by `no-unused-builtin-method-return`.
- A result that is assigned, returned, passed on, awaited or consumed (`toArray()`, `forEach()`, `for...of`).
- `void iterator.map(f)`, an explicit discard.
- `a?.map(f)`, `a.map?.(f)`, `a[method](f)`, and a shadowed `Iterator`.

## Known False Negatives

- Iterators from generator functions, `Map#values()`, `Set#values()`, `String#matchAll()` and user variables (`const it = xs.values(); it.map(f);`) are not proven, so they are not reported.
- Only an unshadowed global `Iterator.from(...)` and `values()`/`keys()`/`entries()` on a proven array start the proof.
- A discarded helper inside a sequence, conditional or `&&` is not reported.

## When Not To Use It

Turn it off if you target runtimes without iterator helpers and use your own lazy `map`.
