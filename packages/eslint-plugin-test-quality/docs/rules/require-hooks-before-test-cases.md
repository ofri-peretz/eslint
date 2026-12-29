---
title: require-hooks-before-test-cases
description: 'Require lifecycle hooks before the test cases of their suite'
tags: ['quality', 'testing']
category: quality
autofix: false
---

> **Keywords:** require hooks before test cases, testing, test quality, ESLint

<!-- @rule-summary -->

Require lifecycle hooks before the test cases of their suite.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-test-quality`](https://www.npmjs.com/package/eslint-plugin-test-quality).

## Quick Summary

| Aspect       | Details                           |
| ------------ | --------------------------------- |
| **Severity** | Warning in `recommended`          |
| **Auto-Fix** | No                                |
| **Category** | Quality                           |
| **Same as**  | `sonarjs/hooks-before-test-cases` |

A hook declared between tests reads as if it applied only to the tests below it; it applies to all of them.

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
describe('s', () => {
  it('a', () => {});
  beforeEach(() => {});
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
describe('s', () => {
  beforeAll(() => {});
  afterAll(() => {});
  it('a', () => {});
});
```

## Options

None.

## What is not reported

- Hooks above the tests read in execution order
- A suite with one hook only is fine
- A suite without tests
- Other statements are not hooks

## Known False Negatives

Hooks registered through a helper function.

## When Not To Use It

Turn it off for files where the pattern is deliberate, through `files` in your flat config.
