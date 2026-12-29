---
title: no-incompatible-assertion-types
description: 'Disallow equality assertions between incompatible types (needs type information)'
tags: ['quality', 'testing']
category: quality
autofix: false
---

> **Keywords:** no incompatible assertion types, testing, test quality, ESLint

<!-- @rule-summary -->

Disallow equality assertions between incompatible types (needs type information).

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-test-quality`](https://www.npmjs.com/package/eslint-plugin-test-quality).

## Quick Summary

| Aspect       | Details                                   |
| ------------ | ----------------------------------------- |
| **Severity** | Warning in `recommended`                  |
| **Auto-Fix** | No                                        |
| **Category** | Quality                                   |
| **Same as**  | `sonarjs/no-incompatible-assertion-types` |

Comparing values of types that can never be equal gives an assertion with a fixed result. Needs type information.

## Examples

### ❌ Incorrect

```ts
import { expect, it, describe, test } from '@jest/globals';
const n: number = 1;
expect(n).toBe('1');
```

### ✅ Correct

```ts
import { expect, it, describe, test } from '@jest/globals';
const n: number = 1;
expect(n).toBe(2);
```

## Options

None.

## What is not reported

- Values of one type can be equal
- A union that shares a member can be equal
- Any is unknown
- Null may be compared with anything
- Without type information nothing is claimed
- A loose comparison coerces
- An object and a string
- Nullish actual is comparable to nothing else
- A type parameter is unknown
- A stubbed method

## Known False Negatives

Object types are not compared structurally with each other.

## When Not To Use It

Turn it off for files where the pattern is deliberate, through `files` in your flat config.
