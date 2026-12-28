---
title: default-export-style
description: 'Default exported functions and classes use one declaration style.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** default-export-style, ESLint rule, oxlint

<!-- @rule-summary -->

Default exported functions and classes use one declaration style.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                        |
| ------------ | ------------------------------ |
| **Severity** | Low                            |
| **Auto-Fix** | None                           |
| **Category** | Conventions                    |
| **Same as**  | `unicorn/default-export-style` |

## Examples

### ❌ Incorrect

```ts
function run() {}
export default run;
```

### ✅ Correct

```ts
export default function run() {}
```

## Options

An object: `functions` and `classes` are each `'inline'` (default), `'separate'` or `'ignore'`.

## Known False Negatives

- Only an `export default` that directly follows the declaration is reported.
- A binding that is reassigned is left alone, because inlining would change the exported value.

## When Not To Use It

Turn it off if your team does not care how the default export is written.
