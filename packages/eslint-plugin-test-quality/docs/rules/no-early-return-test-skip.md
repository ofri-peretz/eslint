---
title: no-early-return-test-skip
description: 'Disallow skipping a test with an early return'
tags: ['quality', 'testing']
category: quality
autofix: false
---

> **Keywords:** no early return test skip, testing, test quality, ESLint

<!-- @rule-summary -->

Disallow skipping a test with an early return.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-test-quality`](https://www.npmjs.com/package/eslint-plugin-test-quality).

## Quick Summary

| Aspect       | Details                      |
| ------------ | ---------------------------- |
| **Severity** | Warning in `recommended`     |
| **Auto-Fix** | Suggestion                   |
| **Category** | Quality                      |
| **Same as**  | `sonarjs/explicit-test-skip` |

A test that returns early is reported as passed although it checked nothing.

## Examples

### ❌ Incorrect

```ts
import {
  expect,
  it,
  describe,
  test,
  vi,
  beforeEach,
  afterEach,
  beforeAll,
  afterAll,
} from 'vitest';
it('a', () => {
  if (!process.env.CI) return;
  expect(x).toBe(1);
});
```

### ✅ Correct

```ts
import { expect, it, describe, test } from '@jest/globals';
it('a', () => {
  expect(x).toBe(1);
  return;
});
```

## Options

None.

## What is not reported

- A return after the assertions skips nothing
- A conditional return that follows an assertion is not a skip
- An explicit skip is reported by the runner
- A return with a value is not a bare skip
- A guard block doing work is not a skip
- Jest globals have no runtime skip
- Parameterized tests are left alone
- An if with else is a branch

## Known False Negatives

Guards inside a helper called by the test.

## When Not To Use It

Turn it off for files where the pattern is deliberate, through `files` in your flat config.
