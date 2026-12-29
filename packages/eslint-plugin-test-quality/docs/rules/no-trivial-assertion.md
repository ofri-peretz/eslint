---
title: no-trivial-assertion
description: 'Disallow assertions that always have the same result'
tags: ['quality', 'testing']
category: quality
autofix: false
---

> **Keywords:** no trivial assertion, testing, test quality, ESLint

<!-- @rule-summary -->

Disallow assertions that always have the same result.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-test-quality`](https://www.npmjs.com/package/eslint-plugin-test-quality).

## Quick Summary

| Aspect       | Details                         |
| ------------ | ------------------------------- |
| **Severity** | Warning in `recommended`        |
| **Auto-Fix** | Suggestion                      |
| **Category** | Quality                         |
| **Same as**  | `sonarjs/no-trivial-assertions` |

An assertion on a literal passes or fails regardless of the code under test.

## Examples

### ❌ Incorrect

```ts
import { expect, it, describe, test } from '@jest/globals';
expect(true).toBe(true);
```

### ✅ Correct

```ts
import { expect, it, describe, test } from '@jest/globals';
expect(f()).toBeTruthy();
```

## Options

None.

## What is not reported

- A value from the code under test can fail
- Expect(false).toBe(true) is used to fail
- Deep equality with a new object is a real comparison
- Different constants can fail
- Deep equality of a variable
- A bigint cannot take unary plus
- Mixed bigint arithmetic throws
- A self referring const has no value
- An unsupported unary operator
- An unknown operand

## Known False Negatives

Constants declared elsewhere.

## When Not To Use It

Turn it off for files where the pattern is deliberate, through `files` in your flat config.
