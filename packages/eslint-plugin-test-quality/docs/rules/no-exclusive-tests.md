---
title: no-exclusive-tests
description: 'Disallow focused (.only) tests and suites'
tags: ['quality', 'testing']
category: quality
autofix: false
---

> **Keywords:** no exclusive tests, testing, test quality, ESLint

<!-- @rule-summary -->

Disallow focused (.only) tests and suites.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-test-quality`](https://www.npmjs.com/package/eslint-plugin-test-quality).

## Quick Summary

| Aspect       | Details                      |
| ------------ | ---------------------------- |
| **Severity** | Warning in `recommended`     |
| **Auto-Fix** | Suggestion                   |
| **Category** | Quality                      |
| **Same as**  | `sonarjs/no-exclusive-tests` |

A committed `.only` silently skips the rest of the suite.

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
it.only('a', () => {});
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
```

## Options

None.

## What is not reported

- A plain test runs with all the others
- Only() on user code is not a runner
- Only that is not called
- Only on an unrelated global
- A computed access
- A renamed import is not matched by name
- A local factory result
- A local value without a call
- A local computed call
- A computed object

## Known False Negatives

A runner renamed through a variable.

## When Not To Use It

Turn it off for files where the pattern is deliberate, through `files` in your flat config.
