---
title: no-async-iterator-callback
description: Disallow async callbacks in synchronous iterator helpers
tags: ['reliability']
category: quality
autofix: false
---

> **Keywords:** no-async-iterator-callback, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

Iterator helpers never await. An async predicate returns a promise, which is truthy, so `filter`, `some`, `every` and `find` give wrong answers, and `forEach` drops rejections.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Severity** | Medium                                                                                                                                           |
| **Auto-Fix** | No                                                                                                                                               |
| **Category** | Reliability                                                                                                                                      |
| **Same as**  | [`unicorn/no-async-iterator-callback`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-async-iterator-callback.md) |

## Examples

### ❌ Incorrect

```js
new Set(ids).values().filter(async (id) => isActive(id));
```

### ✅ Correct

```js
for (const id of ids) {
  if (await isActive(id)) keep.push(id);
}
```

## What is not reported

- Arrays (see `no-array-callback` rules), `map`, `reduce` and async iterators.
- A receiver not proved to be an iterator.

## Options

This rule has no options.

## Known False Negatives

- An iterator received from another module, without type information.

## When Not To Use It

Turn it off if `unicorn/no-async-iterator-callback` already runs on the same files.
