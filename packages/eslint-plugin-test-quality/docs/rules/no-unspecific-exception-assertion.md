---
title: no-unspecific-exception-assertion
description: 'Disallow exception tests that accept any error'
tags: ['quality', 'testing']
category: quality
autofix: false
---

> **Keywords:** no unspecific exception assertion, testing, test quality, ESLint

<!-- @rule-summary -->

Disallow exception tests that accept any error.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-test-quality`](https://www.npmjs.com/package/eslint-plugin-test-quality).

## Quick Summary

| Aspect       | Details                        |
| ------------ | ------------------------------ |
| **Severity** | Warning in `recommended`       |
| **Auto-Fix** | No                             |
| **Category** | Quality                        |
| **Same as**  | `sonarjs/test-check-exception` |

`toThrow()` with no argument accepts any error, including a typo in the test.

## Examples

### ❌ Incorrect

```ts
import { expect, assert } from 'chai';
it('a', () => {
  expect(f).to.throw();
});
```

### ✅ Correct

```ts
import { expect, assert } from 'chai';
it('a', () => {
  expect(f).to.throw(TypeError);
});
```

## Options

None.

## What is not reported

- A named error class is specific
- Passing the error to done keeps it
- Throw outside a test
- A catch outside a test

## Known False Negatives

Error matchers built at run time.

## When Not To Use It

Turn it off for files where the pattern is deliberate, through `files` in your flat config.
