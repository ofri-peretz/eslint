---
title: no-nested-vitest-mock
description: 'Require vi.mock() at module scope'
tags: ['quality', 'testing']
category: quality
autofix: false
---

> **Keywords:** no nested vitest mock, testing, test quality, ESLint

<!-- @rule-summary -->

Require vi.mock() at module scope.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-test-quality`](https://www.npmjs.com/package/eslint-plugin-test-quality).

## Quick Summary

| Aspect       | Details                               |
| ------------ | ------------------------------------- |
| **Severity** | Warning in `recommended`              |
| **Auto-Fix** | No                                    |
| **Category** | Quality                               |
| **Same as**  | `sonarjs/vitest-mock-at-module-scope` |

`vi.mock()` is hoisted to the top of the file, so a nested call runs at a different time than it reads.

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
  vi.mock('./a');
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
vi.mock('./a');
```

## Options

None.

## What is not reported

- A top level vi.mock is where it runs
- Vi.doMock is the runtime form
- Another member of a namespace
- A call result
- Other mock members
- A member of another module

## Known False Negatives

Mocks registered through a helper.

## When Not To Use It

Turn it off for files where the pattern is deliberate, through `files` in your flat config.
