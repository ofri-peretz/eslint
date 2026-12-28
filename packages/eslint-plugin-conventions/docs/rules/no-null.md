---
title: no-null
description: 'undefined is used instead of null.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** no-null, ESLint rule, oxlint

<!-- @rule-summary -->

undefined is used instead of null.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details           |
| ------------ | ----------------- |
| **Severity** | Low               |
| **Auto-Fix** | None              |
| **Category** | Conventions       |
| **Same as**  | `unicorn/no-null` |

## Examples

### ❌ Incorrect

```ts
let user = null;
```

### ✅ Correct

```ts
let user;
```

## Options

`checkArguments` (boolean, default `true`) reports `null` passed to a call. `checkStrictEquality` (boolean, default `false`) reports `=== null`.

## Known False Negatives

- `== null`, `Object.create(null)`, `useRef(null)`, `createContext(null)` and `insertBefore` are accepted.

## When Not To Use It

Turn it off where APIs or database rows use `null`.
