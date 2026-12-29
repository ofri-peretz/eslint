---
title: no-ui-test-debug-command
description: 'Disallow debugging commands in UI tests'
tags: ['quality', 'testing']
category: quality
autofix: true
---

> **Keywords:** no ui test debug command, testing, test quality, ESLint

<!-- @rule-summary -->

Disallow debugging commands in UI tests.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-test-quality`](https://www.npmjs.com/package/eslint-plugin-test-quality).

## Quick Summary

| Aspect       | Details                                 |
| ------------ | --------------------------------------- |
| **Severity** | Warning in `recommended`                |
| **Auto-Fix** | Yes                                     |
| **Category** | Quality                                 |
| **Same as**  | `sonarjs/no-debug-commands-in-ui-tests` |

A left-over pause or debug call stops an unattended run.

## Examples

### ❌ Incorrect

```ts
cy.pause();
```

### ✅ Correct

```ts
cy.get('a').click();
```

## Options

None.

## What is not reported

- Ordinary commands are the test itself
- Debug on an unrelated object is user code
- A computed callee
- A local view
- A plain debug function
- A variable without a value
- An import alias
- A computed require
- Debug of a parameter

## Known False Negatives

Commands reached through an alias.

## When Not To Use It

Turn it off for files where the pattern is deliberate, through `files` in your flat config.
