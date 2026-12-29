---
title: no-duplicate-test-title
description: 'Disallow duplicate test titles within a suite'
tags: ['quality', 'testing']
category: quality
autofix: false
---

> **Keywords:** no duplicate test title, testing, test quality, ESLint

<!-- @rule-summary -->

Disallow duplicate test titles within a suite.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-test-quality`](https://www.npmjs.com/package/eslint-plugin-test-quality).

## Quick Summary

| Aspect       | Details                           |
| ------------ | --------------------------------- |
| **Severity** | Warning in `recommended`          |
| **Auto-Fix** | No                                |
| **Category** | Quality                           |
| **Same as**  | `sonarjs/no-duplicate-test-title` |

Two tests with one title cannot be told apart in a report.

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
describe('x', () => {
  it('a', () => {});
  it('a', () => {});
});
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
it('a', () => {});
it('b', () => {});
```

## Options

None.

## What is not reported

- Different titles identify different tests
- The same title in two suites is unambiguous
- Only one branch of an if/else registers
- Templated titles differ per case
- A title that is not static
- A skipped duplicate does not run
- The else branch first
- A hook between tests
- A focused suite has its own titles
- Computed titles

## Known False Negatives

Titles built from variables.

## When Not To Use It

Turn it off for files where the pattern is deliberate, through `files` in your flat config.
