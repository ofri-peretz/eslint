---
title: no-fixed-wait
description: 'Disallow fixed-duration waits in UI tests'
tags: ['quality', 'testing']
category: quality
autofix: false
---

> **Keywords:** no fixed wait, testing, test quality, ESLint

<!-- @rule-summary -->

Disallow fixed-duration waits in UI tests.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-test-quality`](https://www.npmjs.com/package/eslint-plugin-test-quality).

## Quick Summary

| Aspect       | Details                          |
| ------------ | -------------------------------- |
| **Severity** | Warning in `recommended`         |
| **Auto-Fix** | No                               |
| **Category** | Quality                          |
| **Same as**  | `sonarjs/no-fixed-wait-in-tests` |

A fixed sleep is slow when it is long enough and flaky when it is not.

## Examples

### ❌ Incorrect

```ts
cy.wait(5000);
```

### ✅ Correct

```ts
cy.wait('@users');
```

## Options

None.

## What is not reported

- Waiting on an alias waits for the event
- A locator wait is conditional
- A value the rule cannot read is unknown
- A negative value is not a wait

## Known False Negatives

Sleeps built from `setTimeout` promises.

## When Not To Use It

Turn it off for files where the pattern is deliberate, through `files` in your flat config.
