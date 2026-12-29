---
title: no-inverted-assertion-arguments
description: 'Disallow passing the expected value where the actual value goes'
tags: ['quality', 'testing']
category: quality
autofix: false
---

> **Keywords:** no inverted assertion arguments, testing, test quality, ESLint

<!-- @rule-summary -->

Disallow passing the expected value where the actual value goes.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-test-quality`](https://www.npmjs.com/package/eslint-plugin-test-quality).

## Quick Summary

| Aspect       | Details                                |
| ------------ | -------------------------------------- |
| **Severity** | Warning in `recommended`               |
| **Auto-Fix** | Suggestion                             |
| **Category** | Quality                                |
| **Same as**  | `sonarjs/inverted-assertion-arguments` |

Swapped arguments make the failure message claim the opposite of what happened.

## Examples

### ❌ Incorrect

```ts
import { expect, assert } from 'chai';
it('a', () => {
  assert.equal(1, f());
});
```

### ✅ Correct

```ts
import { expect, assert } from 'chai';
assert.equal(f(), 1);
```

## Options

None.

## What is not reported

- Actual first, expected second is the documented order
- Two computed values have no obvious order
- Jest has the value under test in expect()
- A computed matcher name
- Fail on a deeper object
- An unrelated method
- Equal outside an expectation
- A literal expected value

## Known False Negatives

Two arguments that are both computed, where neither is evidently the expected value.

## When Not To Use It

Turn it off for files where the pattern is deliberate, through `files` in your flat config.
