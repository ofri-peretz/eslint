---
title: prefer-parameterized-tests
description: 'Require copy-pasted tests that differ only in values to be parameterized'
tags: ['quality', 'testing']
category: quality
autofix: false
---

> **Keywords:** prefer parameterized tests, testing, test quality, ESLint

<!-- @rule-summary -->

Require copy-pasted tests that differ only in values to be parameterized.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-test-quality`](https://www.npmjs.com/package/eslint-plugin-test-quality).

## Quick Summary

| Aspect       | Details                       |
| ------------ | ----------------------------- |
| **Severity** | Warning in `recommended`      |
| **Auto-Fix** | No                            |
| **Category** | Quality                       |
| **Same as**  | `sonarjs/parameterized-tests` |

Copied tests that differ only in values drift apart; a table keeps the logic once.

## Examples

### ❌ Incorrect

```ts
import { expect, it, describe, test } from '@jest/globals';
it('a', () => {
  const r = f(1);
  expect(r).toBe(true);
});
it('b', () => {
  const r = f(2);
  expect(r).toBe(true);
});
it('c', () => {
  const r = f(3);
  expect(r).toBe(true);
});
```

### ✅ Correct

```ts
import { expect, it, describe, test } from '@jest/globals';
it('a', () => {
  const r = f(1);
  expect(r).toBe(2);
});
it('b', () => {
  const r = f(2);
  expect(r).toBe(3);
});
```

## Options

None.

## What is not reported

- Two similar tests are not yet a table
- Tests that differ in code are different tests
- Different patterns
- Skipped tests
- Another test function

## Known False Negatives

Tests that differ in structure as well as values.

## When Not To Use It

Turn it off for files where the pattern is deliberate, through `files` in your flat config.
