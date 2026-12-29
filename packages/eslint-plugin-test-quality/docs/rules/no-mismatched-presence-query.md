---
title: no-mismatched-presence-query
description: 'Require getBy* to assert presence and queryBy* to assert absence'
tags: ['quality', 'testing']
category: quality
autofix: true
---

> **Keywords:** no mismatched presence query, testing, test quality, ESLint

<!-- @rule-summary -->

Require getBy* to assert presence and queryBy* to assert absence.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-test-quality`](https://www.npmjs.com/package/eslint-plugin-test-quality).

## Quick Summary

| Aspect       | Details                                   |
| ------------ | ----------------------------------------- |
| **Severity** | Warning in `recommended`                  |
| **Auto-Fix** | Yes                                       |
| **Category** | Quality                                   |
| **Same as**  | `sonarjs/testing-library-query-assertion` |

`queryBy*` returns null and `getBy*` throws, so each only suits one direction of a presence assertion.

## Examples

### ❌ Incorrect

```ts
import {
  screen,
  waitFor,
  waitForElementToBeRemoved,
} from '@testing-library/react';
expect(screen.queryByText('a')).toBeInTheDocument();
```

### ✅ Correct

```ts
import {
  screen,
  waitFor,
  waitForElementToBeRemoved,
} from '@testing-library/react';
expect(screen.getByText('a')).toBeInTheDocument();
```

## Options

None.

## What is not reported

- GetBy asserts presence
- QueryBy asserts absence
- Inside waitFor the query is polled
- Another matcher
- An index on a single query
- Inside waitFor
- A computed matcher
- Poll and element expectations
- GetBy absence inside waitFor
- A query that is not on screen

## Known False Negatives

Queries stored in a variable.

## When Not To Use It

Turn it off for files where the pattern is deliberate, through `files` in your flat config.
