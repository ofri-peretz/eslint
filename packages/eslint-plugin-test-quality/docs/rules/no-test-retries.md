---
title: no-test-retries
description: 'Disallow configuring retries for flaky tests'
tags: ['quality', 'testing']
category: quality
autofix: false
---

> **Keywords:** no test retries, testing, test quality, ESLint

<!-- @rule-summary -->

Disallow configuring retries for flaky tests.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-test-quality`](https://www.npmjs.com/package/eslint-plugin-test-quality).

## Quick Summary

| Aspect       | Details                  |
| ------------ | ------------------------ |
| **Severity** | Warning in `recommended` |
| **Auto-Fix** | No                       |
| **Category** | Quality                  |
| **Same as**  | `sonarjs/stable-tests`   |

Retries turn a flaky test into a passing one and hide the defect.

## Examples

### ❌ Incorrect

```ts
jest.retryTimes(3);
```

### ✅ Correct

```ts
describe('s', () => {
  it('a', () => {});
});
```

## Options

None.

## What is not reported

- A test without retries fails when it is wrong
- Retries() on another object is user code
- Retries outside a suite

## Known False Negatives

Retries configured in a config file that is not linted as a test file, or from the command line.

## When Not To Use It

Turn it off for files where the pattern is deliberate, through `files` in your flat config.
