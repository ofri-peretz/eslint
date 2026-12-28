---
title: no-invalid-file-input-accept
description: Disallow file input `accept` entries that match no file
tags: ['reliability', 'platform-apis']
category: quality
autofix: false
---

> **Keywords:** no-invalid-file-input-accept, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

Disallow file input `accept` entries that match no file.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Medium                                                                                                                                               |
| **Auto-Fix** | No                                                                                                                                                   |
| **Category** | Reliability                                                                                                                                          |
| **Same as**  | [`unicorn/no-invalid-file-input-accept`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-invalid-file-input-accept.md) |

## Examples

### ❌ Incorrect

```jsx
<input type="file" accept="png, image/jpg" />
```

### ✅ Correct

```jsx
<input type="file" accept=".png, image/jpeg" />
```

## What is not reported

- Case, spacing and duplicate variants (browsers accept them), `accept=""` and dynamic values. A valueless `accept` and MIME parameters are reported.

## Options

This rule has no options.

## Known False Negatives

- `setAttribute`, HTML files, and custom components.

## When Not To Use It

Turn it off if `unicorn/no-invalid-file-input-accept` already runs on the same files.
