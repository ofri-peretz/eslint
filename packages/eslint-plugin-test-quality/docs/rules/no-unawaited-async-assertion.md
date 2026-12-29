---
title: no-unawaited-async-assertion
description: 'Require async assertions to be awaited or returned'
tags: ['quality', 'testing']
category: quality
autofix: false
---

> **Keywords:** no unawaited async assertion, testing, test quality, ESLint

<!-- @rule-summary -->

Require async assertions to be awaited or returned.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-test-quality`](https://www.npmjs.com/package/eslint-plugin-test-quality).

## Quick Summary

| Aspect       | Details                         |
| ------------ | ------------------------------- |
| **Severity** | Warning in `recommended`        |
| **Auto-Fix** | No                              |
| **Category** | Quality                         |
| **Same as**  | `sonarjs/async-test-assertions` |

A promise assertion that is not awaited or returned can fail after the test has already passed.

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
it('a', async () => {
  expect(f()).rejects.toThrow();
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
it('a', async () => {
  await expect(f()).rejects.toThrow();
});
```

## Options

None.

## What is not reported

- An awaited rejects assertion is checked
- A returned resolves assertion is checked
- A synchronous matcher needs no await
- A generic playwright matcher is synchronous
- A test with a done callback signals completion itself
- A plain call
- ExpectAsync alone
- A logical statement
- An optional call
- A matcher that is not web first

## Known False Negatives

Promises stored in a variable and never awaited.

## When Not To Use It

Turn it off for files where the pattern is deliberate, through `files` in your flat config.
