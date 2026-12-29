---
title: no-invalid-disappearance-query
description: 'Require queryBy* queries when waiting for an element to disappear'
tags: ['quality', 'testing']
category: quality
autofix: true
---

> **Keywords:** no invalid disappearance query, testing, test quality, ESLint

<!-- @rule-summary -->

Require queryBy* queries when waiting for an element to disappear.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-test-quality`](https://www.npmjs.com/package/eslint-plugin-test-quality).

## Quick Summary

| Aspect       | Details                                                 |
| ------------ | ------------------------------------------------------- |
| **Severity** | Warning in `recommended`                                |
| **Auto-Fix** | Yes                                                     |
| **Category** | Quality                                                 |
| **Same as**  | `sonarjs/testing-library-prefer-query-by-disappearance` |

`getBy*` and `findBy*` throw before the removal can be observed.

## Examples

### ❌ Incorrect

```ts
import {
  screen,
  waitFor,
  waitForElementToBeRemoved,
} from '@testing-library/react';
await waitForElementToBeRemoved(() => screen.getByText('a'));
```

### ✅ Correct

```ts
import {
  screen,
  waitFor,
  waitForElementToBeRemoved,
} from '@testing-library/react';
await waitForElementToBeRemoved(() => screen.queryByText('a'));
```

## Options

None.

## What is not reported

- QueryBy returns null once the element is gone
- An element held before the wait is fine
- A computed member of the namespace
- A member of something that is not a name
- A helper of the same name on a local object
- A named import used as a member

## Known False Negatives

Queries wrapped in a custom helper.

## When Not To Use It

Turn it off for files where the pattern is deliberate, through `files` in your flat config.
