---
title: no-forced-ui-interaction
description: 'Disallow forced UI interactions in browser tests'
tags: ['quality', 'testing']
category: quality
autofix: false
---

> **Keywords:** no forced ui interaction, testing, test quality, ESLint

<!-- @rule-summary -->

Disallow forced UI interactions in browser tests.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-test-quality`](https://www.npmjs.com/package/eslint-plugin-test-quality).

## Quick Summary

| Aspect       | Details                                 |
| ------------ | --------------------------------------- |
| **Severity** | Warning in `recommended`                |
| **Auto-Fix** | No                                      |
| **Category** | Quality                                 |
| **Same as**  | `sonarjs/no-forced-browser-interaction` |

`force: true` clicks what a user could not, so the test passes on a broken page.

## Examples

### ❌ Incorrect

```ts
cy.get('a').click({ force: true });
```

### ✅ Correct

```ts
cy.get('a').click();
```

## Options

None.

## What is not reported

- An ordinary click keeps the actionability checks
- Force: false keeps the checks
- An unrelated object with force is user code
- Force on a plain object
- A computed method
- A non object option
- A plain function
- An unknown receiver
- A factory result
- A destructured name

## Known False Negatives

Options objects stored in a variable.

## When Not To Use It

Turn it off for files where the pattern is deliberate, through `files` in your flat config.
