---
title: prefer-specific-assertion
description: 'Require the dedicated matcher where one exists'
tags: ['quality', 'testing']
category: quality
autofix: false
---

> **Keywords:** prefer specific assertion, testing, test quality, ESLint

<!-- @rule-summary -->

Require the dedicated matcher where one exists.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-test-quality`](https://www.npmjs.com/package/eslint-plugin-test-quality).

## Quick Summary

| Aspect       | Details                              |
| ------------ | ------------------------------------ |
| **Severity** | Warning in `recommended`             |
| **Auto-Fix** | Suggestion                           |
| **Category** | Quality                              |
| **Same as**  | `sonarjs/prefer-specific-assertions` |

A dedicated matcher prints the value that failed instead of `expected false to be true`.

## Examples

### ❌ Incorrect

```ts
import { expect, it, describe, test } from '@jest/globals';
expect(x).toBe(null);
```

### ✅ Correct

```ts
import { expect, it, describe, test } from '@jest/globals';
expect(x).toBeNull();
```

## Options

None.

## What is not reported

- A dedicated matcher is already used
- Comparing with a plain value is specific enough
- Includes on an unknown receiver may not be a string
- Assert negated length has no matcher
- Assert loose equal is a different check
- Node assert has no matcher set
- Cypress without wrap
- Cypress with a value
- A comparison of unknown operands
- A date comparison

## Known False Negatives

Subjects whose meaning depends on a type that is not visible.

## When Not To Use It

Turn it off for files where the pattern is deliberate, through `files` in your flat config.
