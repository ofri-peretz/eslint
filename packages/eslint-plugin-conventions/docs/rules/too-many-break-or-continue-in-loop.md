---
title: too-many-break-or-continue-in-loop
description: 'A loop has at most `max` `break` and `continue` statements.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** too-many-break-or-continue-in-loop, ESLint rule, oxlint

<!-- @rule-summary -->

A loop has at most `max` `break` and `continue` statements.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                                      |
| ------------ | -------------------------------------------- |
| **Severity** | Low                                          |
| **Auto-Fix** | None                                         |
| **Category** | Conventions                                  |
| **Same as**  | `sonarjs/too-many-break-or-continue-in-loop` |

## Examples

### ❌ Incorrect

```ts
for (const x of xs) {
  if (!x) continue;
  if (x.done) break;
}
```

### ✅ Correct

```ts
for (const x of xs.filter(Boolean)) {
  if (x.done) break;
}
```

## Options

`max` (integer, default `1`) is the number of jumps a loop may hold.

## Known False Negatives

- A `break` owned by a `switch` does not count against the loop.

## When Not To Use It

Turn it off for parsers and state machines.
