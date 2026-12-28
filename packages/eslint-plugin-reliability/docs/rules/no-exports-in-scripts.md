---
title: no-exports-in-scripts
description: 'Disallow exports in files that start with a hashbang'
tags: ['reliability', 'modules']
category: quality
autofix: false
---

> **Keywords:** no-exports-in-scripts, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

A file that starts with `#!` is run as a program. An `export` in it is dead code, or a sign that other modules import a file with side effects.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | MEDIUM                                                                                                                                 |
| **Auto-Fix** | No                                                                                                                                     |
| **Category** | Quality                                                                                                                                |
| **Same as**  | [`unicorn/no-exports-in-scripts`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-exports-in-scripts.md) |

## Examples

### ❌ Incorrect

```ts
#!/usr/bin/env node
export function main() {}
```

### ✅ Correct

```ts
#!/usr/bin/env node
import { main } from './main.js';
main();
```

## What is not reported

- Files without a hashbang.
- `module.exports`.

## Options

This rule has no options.

## Known False Negatives

A script without a hashbang is not recognised.

## When Not To Use It

Turn it off for files that are both a bin entry and a library entry.
