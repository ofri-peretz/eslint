---
title: no-invalid-intl-options
description: Disallow `Intl` options that throw or are silently ignored
tags: ['reliability', 'platform-apis']
category: quality
autofix: false
---

> **Keywords:** no-invalid-intl-options, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

Disallow `Intl` options that throw or are silently ignored.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| **Severity** | Medium                                                                                                                                     |
| **Auto-Fix** | No                                                                                                                                         |
| **Category** | Reliability                                                                                                                                |
| **Same as**  | [`unicorn/no-invalid-intl-options`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-invalid-intl-options.md) |

## Examples

### ❌ Incorrect

```js
new Intl.NumberFormat('en', { style: 'currency' });
new Intl.DateTimeFormat('en', { mnth: 'long' });
```

### ✅ Correct

```js
new Intl.NumberFormat('en', { style: 'currency', currency: 'USD' });
```

## What is not reported

- Options the source does not prove (spread, run-time values) and host-dependent values such as locales and time zones.
- `timeStyle` / `dateStyle` on `toLocaleDateString` / `toLocaleTimeString` when the receiver is not proven to be a `Date`.

## Options

This rule has no options.

## Known False Negatives

- Options on a `toLocaleString` or `localeCompare` receiver whose type is not known.

## When Not To Use It

Turn it off if `unicorn/no-invalid-intl-options` already runs on the same files.
