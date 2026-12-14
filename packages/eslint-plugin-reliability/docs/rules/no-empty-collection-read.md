---
title: no-empty-collection-read
description: Disallow reading or iterating a local array, Map or Set that is never filled.
tags: ['reliability', 'logic', 'readability']
category: quality
autofix: false
---

> **Keywords:** no-empty-collection-read, empty collection, read of empty array, ESLint rule, oxlint, ESLint rule, oxlint

<!-- @rule-summary -->

A local collection that is created empty and never given anything can only return nothing when read: `array[2]` is `undefined`, `forEach` runs zero times, `map.get(k)` misses. The read is dead code, or the line that fills the collection is missing.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                  |
| ------------ | -------------------------------------------------------------------------------------------------------- |
| **Severity** | Medium                                                                                                   |
| **Auto-Fix** | None                                                                                                     |
| **Category** | Reliability                                                                                              |
| **Same as**  | [`sonarjs/no-empty-collection`](https://sonarsource.github.io/rspec/#/rspec/?search=no-empty-collection) |

## Examples

### ❌ Incorrect

```js
function first(extra) {
  const items = [];
  return items.concat(extra);
}

const cache = new Map();
export const hit = (k) => cache.get(k);
```

### ✅ Correct

```js
function first(extra) {
  const items = [];
  items.push(...extra);
  return items;
}

const cache = new Map();
export const hit = (k) => {
  if (!cache.has(k)) cache.set(k, load(k));
  return cache.get(k);
};
```

## What is not reported

- A collection created with values, or with a size (`new Array(5)`).
- A collection that is filled (`push`, `set`, `add`, an element store, `x[i] ||= v`), handed to another function, returned, aliased, or reassigned.
- A variable with more than one declaration, or one without an initial collection.
- An element read used as a store target (`x[0] = 1`, `[x[0]] = pair`).
- Compound `x[0] += 1` is a read, and is reported.

## Options

This rule has no options.

## Known False Negatives

- A collection filled through an alias, a spread, a destructuring assignment or a callback; those count as a fill and silence the rule.
- Reads in a different function than the declaration when the binding is shared.
- Typed arrays and collections built by a call.

## When Not To Use It

Turn it off if `sonarjs/no-empty-collection` already runs on the same files.
