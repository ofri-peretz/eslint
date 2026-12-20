---
title: no-intermediate-array-in-for-of
description: Disallow .map() and .filter() directly in a for...of header, which builds an array just to loop over it.
tags: ['maintainability', 'performance']
category: quality
autofix: false
---

> **Keywords:** no-intermediate-array-in-for-of, for of map, for of filter, intermediate array, allocation, ESLint rule, oxlint

<!-- @rule-summary -->

`for (const x of xs.map(f))` builds a whole array and then walks it once. Apply the callback, or a `continue` guard, inside the loop body instead. The rule reports `.map(cb)` and `.filter(cb)` in the header of `for…of` and `for await…of`. A receiver that is an iterator (`set.values()`, `map.entries()`, ...) is skipped, since iterator helpers are lazy.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                                          |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                              |
| **Auto-Fix** | None                                                                                                                             |
| **Category** | Maintainability                                                                                                                  |
| **Same as**  | [`unicorn/no-duplicate-loops`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-duplicate-loops.md) |

## Examples

### ❌ Incorrect

```js
for (const user of users.filter(isActive)) {
  notify(user);
}
```

### ✅ Correct

```js
for (const user of users) {
  if (!isActive(user)) continue;
  notify(user);
}
```

## What is not reported

- `.map` / `.filter` on `.values()`, `.keys()` or `.entries()` of a collection, which are lazy iterator helpers.
- Other methods such as `.slice()` or `.flatMap()`.
- Optional calls and computed method names.

## Options

This rule has no options.

## Known False Negatives

- A lazy iterator held in a variable (`const it = set.values(); for (x of it.map(f))`) is not reported either way; only the call shape is inspected.
- `.map`/`.filter` on a receiver that is not an array (a custom class) is reported, since the receiver's type is not known.

## When Not To Use It

Turn it off if `unicorn/no-duplicate-loops` already runs on the same files, or where the intermediate array is wanted (for example the callback must finish for every item before the loop starts).
