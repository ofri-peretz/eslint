---
title: no-useless-template-literals
description: Disallow interpolating a literal into a template literal
tags: ['maintainability', 'unnecessary-code']
category: quality
autofix: false
---

> **Keywords:** no-useless-template-literals, ESLint rule, oxlint

<!-- @rule-summary -->

Interpolating a literal is a long way to write the text itself, and `` `${value}` `` alone is a long way to write `String(value)`.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                                                  |
| **Auto-Fix** | None                                                                                                                                                 |
| **Category** | Maintainability                                                                                                                                      |
| **Same as**  | [`unicorn/no-useless-template-literals`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-template-literals.md) |

## Examples

### ❌ Incorrect

```js
const s = `id-${1}`;
const t = `${value}`;
```

### ✅ Correct

```js
const s = 'id-1';
const t = String(value);
```

## Options

This rule has no options.

## What is not reported

- Tagged templates, which see the parts separately.
- `` `${value}` as const ``, and in TypeScript a lone value where type information does not show a `string` fits.

## Known False Negatives

- Interpolated constants declared elsewhere.

## When Not To Use It

Turn it off where the team accepts this pattern on purpose.
