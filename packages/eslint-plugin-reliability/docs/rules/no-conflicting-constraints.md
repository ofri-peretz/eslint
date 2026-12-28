---
title: no-conflicting-constraints
description: Disallow form constraints whose minimum is greater than the maximum
tags: ['reliability']
category: quality
autofix: false
---

> **Keywords:** no-conflicting-constraints, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

Such a field can never hold a valid value, so the form cannot be submitted.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Severity** | Medium                                                                                                                                           |
| **Auto-Fix** | No                                                                                                                                               |
| **Category** | Reliability                                                                                                                                      |
| **Same as**  | [`unicorn/no-conflicting-constraints`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-conflicting-constraints.md) |

## Examples

### ❌ Incorrect

```jsx
<input type="number" min={10} max={1} />
```

### ✅ Correct

```jsx
<input type="number" min={1} max={10} />
```

## What is not reported

- Spread attributes, unresolved values, date and time inputs, custom components.

## Options

This rule has no options.

## Known False Negatives

- HTML files and CSS media or container queries: this plugin lints JavaScript and TypeScript.

## When Not To Use It

Turn it off if `unicorn/no-conflicting-constraints` already runs on the same files.
