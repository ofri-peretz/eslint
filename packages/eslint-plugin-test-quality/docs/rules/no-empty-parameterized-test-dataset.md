---
title: no-empty-parameterized-test-dataset
description: 'Disallow parameterized tests with no cases'
tags: ['quality', 'testing']
category: quality
autofix: false
---

> **Keywords:** no empty parameterized test dataset, testing, test quality, ESLint

<!-- @rule-summary -->

Disallow parameterized tests with no cases.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-test-quality`](https://www.npmjs.com/package/eslint-plugin-test-quality).

## Quick Summary

| Aspect       | Details                                       |
| ------------ | --------------------------------------------- |
| **Severity** | Warning in `recommended`                      |
| **Auto-Fix** | No                                            |
| **Category** | Quality                                       |
| **Same as**  | `sonarjs/no-empty-parameterized-test-dataset` |

A table with no rows declares no tests, and the suite stays green.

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
it.each([])('%s', (a) => {});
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
it.each([1])('%s', (a) => {});
```

## Options

None.

## What is not reported

- A table with rows produces tests
- A table filled elsewhere is unknown
- An imported table is unknown
- A reassigned table is unknown
- A mapped table is unknown
- A table declared without a value
- A spread table
- A curried call that is not a table

## Known False Negatives

Imported or computed tables.

## When Not To Use It

Turn it off for files where the pattern is deliberate, through `files` in your flat config.
