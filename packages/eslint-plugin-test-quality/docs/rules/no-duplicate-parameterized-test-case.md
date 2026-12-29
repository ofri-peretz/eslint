---
title: no-duplicate-parameterized-test-case
description: 'Disallow duplicate rows in a parameterized test'
tags: ['quality', 'testing']
category: quality
autofix: true
---

> **Keywords:** no duplicate parameterized test case, testing, test quality, ESLint

<!-- @rule-summary -->

Disallow duplicate rows in a parameterized test.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-test-quality`](https://www.npmjs.com/package/eslint-plugin-test-quality).

## Quick Summary

| Aspect       | Details                                        |
| ------------ | ---------------------------------------------- |
| **Severity** | Warning in `recommended`                       |
| **Auto-Fix** | Yes                                            |
| **Category** | Quality                                        |
| **Same as**  | `sonarjs/no-duplicate-parameterized-test-case` |

A repeated row runs the same test twice and usually means a case was meant to differ.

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
it.each([
  [1, 2],
  [1, 2],
])('%s', (a, b) => {});
```

### ✅ Correct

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
it.each([
  [1, 2],
  [2, 3],
])('%s', (a, b) => {});
```

## Options

None.

## What is not reported

- Distinct rows each add a case
- A computed table is unknown
- Spread rows are unknown
- Holes are not rows

## Known False Negatives

Rows built at run time.

## When Not To Use It

Turn it off for files where the pattern is deliberate, through `files` in your flat config.
