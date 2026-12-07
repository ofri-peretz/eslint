---
title: no-empty-file
description: Disallow source files that contain no code.
tags: ['conventions', 'ai-generated-code']
category: quality
autofix: false
---

> **Keywords:** no-empty-file, empty file, comment-only file, dead file, ESLint rule, oxlint

<!-- @rule-summary -->

A source file with nothing but whitespace, comments, directives such as `'use strict'`, or empty statements. Usually generated output, or a file whose last export moved away and the file was left behind.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                                                                                                                |
| ------------ | ---------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                    |
| **Auto-Fix** | None                                                                                                                   |
| **Category** | Conventions                                                                                                            |
| **Same as**  | [`unicorn/no-empty-file`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-empty-file.md) |

## Examples

### ❌ Incorrect

```js
// moved to ./format.ts
```

### ✅ Correct

```js
export { format } from './format';
```

## What is not reported

- Any statement, declaration, import or export, including `export {}`.

## When Not To Use It

Turn it off if `unicorn/no-empty-file` already runs on the same files, or exclude files that are empty on purpose (a placeholder a tool requires).
