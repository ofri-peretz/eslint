---
title: no-oversized-mocha-timeout
description: 'Disallow Mocha timeouts above the largest timer delay'
tags: ['quality', 'testing']
category: quality
autofix: false
---

> **Keywords:** no oversized mocha timeout, testing, test quality, ESLint

<!-- @rule-summary -->

Disallow Mocha timeouts above the largest timer delay.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-test-quality`](https://www.npmjs.com/package/eslint-plugin-test-quality).

## Quick Summary

| Aspect       | Details                    |
| ------------ | -------------------------- |
| **Severity** | Warning in `recommended`   |
| **Auto-Fix** | No                         |
| **Category** | Quality                    |
| **Same as**  | `sonarjs/disabled-timeout` |

A delay above 2147483647 ms overflows the timer and silently disables the timeout.

## Examples

### ❌ Incorrect

```ts
describe('s', function () {
  this.timeout(2147483648);
});
```

### ✅ Correct

```ts
describe('s', function () {
  this.timeout(5000);
});
```

## Options

None.

## What is not reported

- A timeout within the timer range is honoured
- Zero is the documented way to disable it
- A non-literal value is unknown
- Another this method

## Known False Negatives

Values computed at run time.

## When Not To Use It

Turn it off for files where the pattern is deliberate, through `files` in your flat config.
