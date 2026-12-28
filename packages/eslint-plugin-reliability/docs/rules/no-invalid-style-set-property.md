---
title: no-invalid-style-set-property
description: Disallow `style.setProperty()` arguments the browser ignores
tags: ['reliability', 'platform-apis']
category: quality
autofix: false
---

> **Keywords:** no-invalid-style-set-property, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

Disallow `style.setProperty()` arguments the browser ignores.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                                |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Severity** | Medium                                                                                                                                                 |
| **Auto-Fix** | No                                                                                                                                                     |
| **Category** | Reliability                                                                                                                                            |
| **Same as**  | [`unicorn/no-invalid-style-set-property`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-invalid-style-set-property.md) |

## Examples

### ❌ Incorrect

```js
element.style.setProperty('backgroundColor', 'red');
element.style.setProperty('color', 'red !important');
```

### ✅ Correct

```js
element.style.setProperty('background-color', 'red');
element.style.setProperty('color', 'red', 'important');
```

## What is not reported

- A receiver that is not a `style` object, custom properties (`--*`), and values built at runtime.

## Options

This rule has no options.

## Known False Negatives

- A style object held under another name, without type information.

## When Not To Use It

Turn it off if `unicorn/no-invalid-style-set-property` already runs on the same files.
