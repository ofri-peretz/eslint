---
title: no-immediate-mutation
description: 'Disallow mutating a value in the statement right after it is created'
tags: ['reliability', 'clarity']
category: quality
autofix: false
---

> **Keywords:** no-immediate-mutation, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

An array, object, `Set` or `Map` that the very next statement fills can be written complete.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | LOW                                                                                                                                    |
| **Auto-Fix** | No                                                                                                                                     |
| **Category** | Quality                                                                                                                                |
| **Same as**  | [`unicorn/no-immediate-mutation`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-immediate-mutation.md) |

## Examples

### ❌ Incorrect

```ts
const names = ['a'];
names.push('b');

const options = {};
options.cache = true;
```

### ✅ Correct

```ts
const names = ['a', 'b'];
const options = { cache: true };
```

## What is not reported

- A statement in between.
- A mutation that reads the value itself, `a.push(a.length)`.
- `Set` and `Map` built from a non-literal iterable.
- Conditional mutations.

## Options

This rule has no options.

## Known False Negatives

Only the first mutation after the declaration is reported.

## When Not To Use It

Turn it off if you prefer one statement per entry.
