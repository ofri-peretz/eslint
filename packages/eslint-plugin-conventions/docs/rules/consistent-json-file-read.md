---
title: consistent-json-file-read
description: 'Require one way of reading a JSON file: as a string (default) or as a buffer.'
tags: ['conventions']
category: quality
autofix: true
---

> **Keywords:** consistent-json-file-read, ESLint rule, oxlint

<!-- @rule-summary -->

Require one way of reading a JSON file: as a string (default) or as a buffer.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                                                                                                                                        |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                                            |
| **Auto-Fix** | Auto-fix                                                                                                                                       |
| **Category** | Conventions                                                                                                                                    |
| **Same as**  | [`unicorn/consistent-json-file-read`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/consistent-json-file-read.md) |

## Examples

### ❌ Incorrect

```js
JSON.parse(fs.readFileSync(file));
```

### ✅ Correct

```js
JSON.parse(fs.readFileSync(file, 'utf8'));
```

## Options

`"string"` (default) reads with an encoding; `"buffer"` reads without one.

## Known False Negatives

- A file read stored in a variable before it is parsed.
- `readFile` wrappers that are not `fs`.

## When Not To Use It

Turn it off if [`unicorn/consistent-json-file-read`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/consistent-json-file-read.md) already runs on the same files.
