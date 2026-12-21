---
title: no-unnecessary-fetch-options
description: Disallow fetch options that repeat their default values.
tags: ['maintainability', 'unnecessary-code']
category: quality
autofix: false
---

> **Keywords:** no-unnecessary-fetch-options, ESLint rule, oxlint

<!-- @rule-summary -->

`fetch(url, { method: 'GET' })` passes the value `fetch` uses anyway, and `fetch(url, {})` passes nothing. Only a literal URL is checked: a variable could hold a `Request`, whose own options these would override.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                                                  |
| **Auto-Fix** | None                                                                                                                                                 |
| **Category** | Maintainability                                                                                                                                      |
| **Same as**  | [`unicorn/no-unnecessary-fetch-options`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-unnecessary-fetch-options.md) |

## Examples

### ❌ Incorrect

```js
fetch('/api/users', { method: 'GET' });
fetch('/api/users', {});
```

### ✅ Correct

```js
fetch('/api/users');
fetch('/api/users', { method: 'POST' });
```

## Options

This rule has no options.

## What is not reported

- Calls whose first argument is a variable, because it may be a `Request`.
- Options that are not in the defaults table, such as `headers` or `body`.
- Objects with a spread or a duplicated key.

## Known False Negatives

- `fetch(url, init)` where `init` is a variable is not checked.
- Only the defaults for a plain URL are listed; a default that differs for a `Request` is not reported.

## When Not To Use It

Turn it off if the code base always passes a `Request` as the first argument, where these defaults are not the same as the implicit ones.
