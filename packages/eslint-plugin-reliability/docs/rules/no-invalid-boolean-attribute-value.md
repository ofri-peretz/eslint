---
title: no-invalid-boolean-attribute-value
description: Disallow values such as "false" on HTML boolean attributes
tags: ['reliability', 'platform-apis']
category: quality
autofix: false
---

> **Keywords:** no-invalid-boolean-attribute-value, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

Disallow values such as "false" on HTML boolean attributes.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Medium                                                                                                                                                           |
| **Auto-Fix** | No                                                                                                                                                               |
| **Category** | Reliability                                                                                                                                                      |
| **Same as**  | [`unicorn/no-invalid-boolean-attribute-value`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-invalid-boolean-attribute-value.md) |

## Examples

### ❌ Incorrect

```js
const input = document.createElement('input');
input.setAttribute('disabled', 'false');
```

### ✅ Correct

```js
input.removeAttribute('disabled');
```

## What is not reported

- A receiver not proven to be the HTML element that has the attribute. `querySelector` proves it only on `document`, with a `tag`, `tag.class` or `tag#id` descendant list; `closest` is not followed.
- Uppercase attribute names, and the attribute's own name as its value in any case.

## Options

This rule has no options.

## Known False Negatives

- JSX and HTML attributes, and elements reached through untyped variables.

## When Not To Use It

Turn it off if `unicorn/no-invalid-boolean-attribute-value` already runs on the same files.
