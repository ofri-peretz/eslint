---
title: no-blob-to-file
description: Disallow wrapping a `Blob` in a `File` that adds nothing
tags: ['reliability']
category: quality
autofix: false
---

> **Keywords:** no-blob-to-file, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

`FormData` and `URL.createObjectURL` take a `Blob` directly, so the `File` is a needless copy.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Medium                                                                                                                     |
| **Auto-Fix** | No                                                                                                                         |
| **Category** | Reliability                                                                                                                |
| **Same as**  | [`unicorn/no-blob-to-file`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-blob-to-file.md) |

## Examples

### ❌ Incorrect

```js
const file = new File([blob], 'image.jpg');
formData.append('file', file);
```

### ✅ Correct

```js
formData.append('file', blob, 'image.jpg');
```

## What is not reported

- A `File` given options, used twice, or passed anywhere else.

## Options

This rule has no options.

## Known False Negatives

- A `Blob` received as a parameter or from `fetch`.

## When Not To Use It

Turn it off if `unicorn/no-blob-to-file` already runs on the same files.
