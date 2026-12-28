---
title: prefer-blob-reading-methods
description: 'Prefer `Blob#text()` and `Blob#arrayBuffer()` over `FileReader#readAsText()` and `#readAsArrayBuffer()`.'
tags: ['modernization']
category: modernization
autofix: false
---

> **Keywords:** prefer-blob-reading-methods, ESLint rule, oxlint

<!-- @rule-summary -->

Prefer `Blob#text()` and `Blob#arrayBuffer()` over `FileReader#readAsText()` and `#readAsArrayBuffer()`.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-modernization`](https://www.npmjs.com/package/eslint-plugin-modernization).

## Quick Summary

| Aspect       | Details                                                                                                                                            |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Warning (modern JavaScript)                                                                                                                        |
| **Auto-Fix** | Report only                                                                                                                                        |
| **Category** | Modernization                                                                                                                                      |
| **Same as**  | [`unicorn/prefer-blob-reading-methods`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/prefer-blob-reading-methods.md) |

## Rule Details

Prefer `Blob#text()` over `FileReader#readAsText(blob)` and `Blob#arrayBuffer()` over `FileReader#readAsArrayBuffer(blob)`. The rule reports only; the fix changes control flow (events become `await`). It decides by the shape of the code only, and stays silent when the shape is not clear.

## Examples

### ❌ Incorrect

```js
reader.readAsText(blob);
reader.readAsArrayBuffer(file);
```

### ✅ Correct

```js
const text = await blob.text();
const buffer = await file.arrayBuffer();
reader.readAsDataURL(blob);
```

## Options

This rule has no options.

## When Not To Use It

Keep `FileReader` when you need `progress` events or must support runtimes without `Blob#text()` (before Node 18 and Safari 14).

## Known False Negatives

- `readAsDataURL` and `readAsBinaryString`: they have no direct Blob equivalent.
- Calls with an encoding argument: `Blob#text()` is always UTF-8.
- Receivers proven by types to be something other than `FileReader` are skipped.
