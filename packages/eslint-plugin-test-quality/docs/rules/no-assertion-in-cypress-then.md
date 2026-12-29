---
title: no-assertion-in-cypress-then
description: 'Disallow non-retrying assertions after Cypress DOM queries'
tags: ['quality', 'testing']
category: quality
autofix: false
---

> **Keywords:** no assertion in cypress then, testing, test quality, ESLint

<!-- @rule-summary -->

Disallow non-retrying assertions after Cypress DOM queries.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-test-quality`](https://www.npmjs.com/package/eslint-plugin-test-quality).

## Quick Summary

| Aspect       | Details                         |
| ------------ | ------------------------------- |
| **Severity** | Warning in `recommended`        |
| **Auto-Fix** | Suggestion                      |
| **Category** | Quality                         |
| **Same as**  | `sonarjs/prefer-cypress-should` |

`.then()` runs once, so the assertion inside it is not retried the way `.should()` is.

## Examples

### ❌ Incorrect

```ts
cy.get('a').then(($a) => {
  expect($a.text()).to.equal('x');
});
```

### ✅ Correct

```ts
cy.get('a').should(($a) => {
  expect($a.text()).to.equal('x');
});
```

## Options

None.

## What is not reported

- Should() already retries
- Then() that does work is needed
- A request is not a DOM query
- A call with arguments may do work
- An unbound name is not retry safe
- A spread in an array is not retry safe
- A computed object key is not retry safe
- A **proto** key is not retry safe
- A delete expression mutates
- A member of a non literal may be a getter

## Known False Negatives

Callbacks passed by name from another module.

## When Not To Use It

Turn it off for files where the pattern is deliberate, through `files` in your flat config.
