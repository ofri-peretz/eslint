---
title: no-assertion-outside-test
description: 'Disallow assertions outside a test case or hook'
tags: ['quality', 'testing']
category: quality
autofix: false
---

> **Keywords:** no assertion outside test, testing, test quality, ESLint

<!-- @rule-summary -->

Disallow assertions outside a test case or hook.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-test-quality`](https://www.npmjs.com/package/eslint-plugin-test-quality).

## Quick Summary

| Aspect       | Details                            |
| ------------ | ---------------------------------- |
| **Severity** | Warning in `recommended`           |
| **Auto-Fix** | No                                 |
| **Category** | Quality                            |
| **Same as**  | `sonarjs/assertions-in-test-cases` |

An assertion at module or suite level runs while tests are being collected: a failure takes down the whole file or is reported against no test.

## Examples

### ❌ Incorrect

```ts
import { expect, assert } from 'chai';
expect(x).to.equal(1);
it('a', () => {});
```

### ✅ Correct

```ts
import { expect, assert } from 'chai';
it('a', () => {
  expect(1 + x).to.equal(2);
});
```

## Options

None.

## What is not reported

- An assertion inside a test is in place
- An assertion inside a hook is in place
- A helper function may assert for its callers
- A local function called expect is user code
- An expect that is stored is not reported here
- A type level expect
- A chai property assertion at module level
- Expect.assertions at module level
- Expect.hasAssertions at module level
- Expect.fail at module level

## Known False Negatives

Assertions reached through a helper that is called at module level.

## When Not To Use It

Turn it off for files where the pattern is deliberate, through `files` in your flat config.
