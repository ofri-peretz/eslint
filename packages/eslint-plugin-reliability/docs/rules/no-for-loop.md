---
title: no-for-loop
description: 'Disallow an index for loop that for...of expresses'
tags: ['reliability', 'loops']
category: quality
autofix: false
---

> **Keywords:** no-for-loop, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

A loop that counts from 0 to `items.length` only to read `items[i]` says the same as `for…of`, with room for an off-by-one.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                            |
| ------------ | ------------------------------------------------------------------------------------------------------------------ |
| **Severity** | LOW                                                                                                                |
| **Auto-Fix** | No                                                                                                                 |
| **Category** | Quality                                                                                                            |
| **Same as**  | [`unicorn/no-for-loop`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-for-loop.md) |

## Examples

### ❌ Incorrect

```ts
for (let i = 0; i < items.length; i++) {
  use(items[i]);
}
```

### ✅ Correct

```ts
for (const item of items) {
  use(item);
}
```

## What is not reported

- Loops that write `items[i]`, the index, or use `items` in another way.
- Loops that call, tag or delete `items[i]`: `for…of` would drop the `this` binding.
- Array-likes that are not iterable (with type information) and values known not to be arrays.
- A step other than one, or a body without braces.

## Options

This rule has no options.

## Known False Negatives

- `this.items` and other member expressions.
- Loops that do not declare the index.

## When Not To Use It

Turn it off in hot paths where you measured the index loop to be faster.
