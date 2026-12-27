---
title: no-incorrect-query-selector
description: 'Disallow misreading what querySelector and querySelectorAll return'
tags: ['reliability', 'dom']
category: quality
autofix: false
---

> **Keywords:** no-incorrect-query-selector, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

`querySelectorAll` always returns a list, so it is never falsy or nullish. `querySelector` returns `null`, never `undefined`.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                            |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | MEDIUM                                                                                                                                             |
| **Auto-Fix** | No                                                                                                                                                 |
| **Category** | Quality                                                                                                                                            |
| **Same as**  | [`unicorn/no-incorrect-query-selector`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-incorrect-query-selector.md) |

## Examples

### ❌ Incorrect

```ts
if (document.querySelectorAll('.item')) show();
const first = document.querySelectorAll('.item')[0];
if (document.querySelector('.a') !== undefined) show();
```

### ✅ Correct

```ts
if (document.querySelectorAll('.item').length > 0) show();
const first = document.querySelector('.item');
if (document.querySelector('.a') !== null) show();
```

## What is not reported

- Any other index or method on the list.
- A `let` that is reassigned.
- `#id` selectors passed to `querySelector`, and compound selectors.

## Options

This rule has no options.

## Known False Negatives

Lists stored in properties or returned by functions.

## When Not To Use It

Turn it off in code with no DOM that has its own `querySelectorAll` returning something else.
