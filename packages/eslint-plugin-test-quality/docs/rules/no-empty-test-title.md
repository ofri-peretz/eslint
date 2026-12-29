---
title: no-empty-test-title
description: 'Disallow empty test and suite titles'
tags: ['quality', 'testing']
category: quality
autofix: false
---

> **Keywords:** no empty test title, testing, test quality, ESLint

<!-- @rule-summary -->

Disallow empty test and suite titles.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-test-quality`](https://www.npmjs.com/package/eslint-plugin-test-quality).

## Quick Summary

| Aspect       | Details                       |
| ------------ | ----------------------------- |
| **Severity** | Warning in `recommended`      |
| **Auto-Fix** | No                            |
| **Category** | Quality                       |
| **Same as**  | `sonarjs/no-empty-test-title` |

A blank title leaves a failure report with nothing to say.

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
it('', () => {});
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
it('adds', () => {});
```

## Options

None.

## What is not reported

- A title says what is verified
- A test without a callback has no title to check

## Known False Negatives

Titles built from variables.

## When Not To Use It

Turn it off for files where the pattern is deliberate, through `files` in your flat config.
