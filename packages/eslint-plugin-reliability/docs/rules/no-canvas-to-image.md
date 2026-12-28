---
title: no-canvas-to-image
description: Disallow converting a canvas to an image only to draw it again
tags: ['reliability']
category: quality
autofix: false
---

> **Keywords:** no-canvas-to-image, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

`drawImage` accepts a canvas. Encoding it to a data URL, or copying its pixels, to draw it again wastes time and memory.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                          |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Medium                                                                                                                           |
| **Auto-Fix** | No                                                                                                                               |
| **Category** | Reliability                                                                                                                      |
| **Same as**  | [`unicorn/no-canvas-to-image`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-canvas-to-image.md) |

## Examples

### ❌ Incorrect

```js
const image = await loadImage(canvas.toDataURL());
context.drawImage(image, 0, 0);
```

### ✅ Correct

```js
context.drawImage(canvas, 0, 0);
```

## What is not reported

- A receiver not proved to be a canvas, and pixel data that is changed or read elsewhere.

## Options

This rule has no options.

## Known False Negatives

- A canvas from a factory the file does not show, without type information.

## When Not To Use It

Turn it off if `unicorn/no-canvas-to-image` already runs on the same files.
