---
title: require-test-assertion
description: 'Require every test case to assert something'
tags: ['quality', 'testing']
category: quality
autofix: false
---

> **Keywords:** require test assertion, testing, test quality, ESLint

<!-- @rule-summary -->

Require every test case to assert something.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-test-quality`](https://www.npmjs.com/package/eslint-plugin-test-quality).

## Quick Summary

| Aspect       | Details                       |
| ------------ | ----------------------------- |
| **Severity** | Warning in `recommended`      |
| **Auto-Fix** | No                            |
| **Category** | Quality                       |
| **Same as**  | `sonarjs/assertions-in-tests` |

A test without an assertion passes whatever the code does.

## Examples

### ❌ Incorrect

```ts
import { expect, it, describe, test } from '@jest/globals';
it('a', () => {
  f();
});
```

### ✅ Correct

```ts
import { expect, it, describe, test } from '@jest/globals';
it('a', () => {
  expect(f()).toBe(1);
});
```

## Options

None.

## What is not reported

- A test with an expect asserts
- A local helper that asserts counts
- A skipped test is not required to assert
- A test with node:assert asserts
- A cypress command chain that asserts counts
- A typed helper found through the checker counts
- A named callback that asserts
- A chai property assertion
- A should property
- An error passed to done

## Known False Negatives

A helper imported from another module is assumed to assert when it cannot be read.

## When Not To Use It

Turn it off for files where the pattern is deliberate, through `files` in your flat config.
