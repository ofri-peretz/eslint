---
title: no-write-only-collection
description: Disallow a local array, Map or Set that is filled but never read.
tags: ['reliability', 'dead-code', 'readability']
category: quality
autofix: false
---

> **Keywords:** no-write-only-collection, unused collection, write-only array, ESLint rule, ESLint rule, oxlint

<!-- @rule-summary -->

A local array, `Map` or `Set` that is only ever pushed to, set or cleared is built for nothing: no line reads it, returns it or passes it on. It is usually a leftover from a refactor, or a result that was meant to be returned.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------------------------- |
| **Severity** | Medium                                                                                                     |
| **Auto-Fix** | None                                                                                                       |
| **Category** | Reliability                                                                                                |
| **Same as**  | [`sonarjs/no-unused-collection`](https://sonarsource.github.io/rspec/#/rspec/?search=no-unused-collection) |

## Examples

### ❌ Incorrect

```js
function collect(items) {
  const seen = new Set();
  for (const item of items) {
    seen.add(item.id);
  }
}
```

### ✅ Correct

```js
function collect(items) {
  const seen = new Set();
  for (const item of items) {
    seen.add(item.id);
  }
  return seen;
}
```

## What is not reported

- A collection that is returned, read (`x[0]`, `x.get(k)`, `x.length`), iterated, or passed to another function.
- An exported binding, and one with more than one declaration.
- A variable that is ever assigned something other than a collection built in place.
- An assignment whose value is used, such as `list.push(sub = [])`.
- Typed arrays (`new Uint8Array(n)`): they are not tracked.
- A collection with no write at all; that is an unused variable, which `no-unused-vars` reports.

## Options

This rule has no options.

## Known False Negatives

- A collection that escapes the file, or is passed to any function, even one that never reads it.
- Typed arrays and collections built by a call (`Array.from(x)`, `makeList()`).
- Fields on `this` and object properties: only local variables are tracked.

## When Not To Use It

Turn it off if `sonarjs/no-unused-collection` already runs on the same files.
