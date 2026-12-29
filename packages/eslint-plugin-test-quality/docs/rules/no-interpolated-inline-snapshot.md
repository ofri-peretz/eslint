---
title: no-interpolated-inline-snapshot
description: 'Disallow interpolation in inline snapshots'
tags: ['quality', 'testing']
category: quality
autofix: false
---

> **Keywords:** no interpolated inline snapshot, testing, test quality, ESLint

<!-- @rule-summary -->

Disallow interpolation in inline snapshots.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-test-quality`](https://www.npmjs.com/package/eslint-plugin-test-quality).

## Quick Summary

| Aspect       | Details                                        |
| ------------ | ---------------------------------------------- |
| **Severity** | Warning in `recommended`                       |
| **Auto-Fix** | No                                             |
| **Category** | Quality                                        |
| **Same as**  | `sonarjs/no-interpolation-in-inline-snapshots` |

An interpolated inline snapshot cannot be updated by the runner and no longer pins a value.

## Examples

### ❌ Incorrect

```ts
import { expect, it, describe, test } from '@jest/globals';
expect(x).toMatchInlineSnapshot(`${y}`);
```

### ✅ Correct

```ts
import { expect, it, describe, test } from '@jest/globals';
expect(x).toMatchInlineSnapshot(`"a"`);
```

## Options

None.

## What is not reported

- A literal snapshot is the recorded output
- A file snapshot takes no inline text
- An unknown chain word

## Known False Negatives

Snapshots passed as a variable.

## When Not To Use It

Turn it off for files where the pattern is deliberate, through `files` in your flat config.
