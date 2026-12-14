---
title: no-duplicate-set-entry
description: Disallow the same entry twice in a `new Set([...])` literal.
tags: ['reliability', 'collections', 'logic']
category: quality
autofix: false
---

> **Keywords:** no-duplicate-set-entry, Set, duplicate, SameValueZero, ESLint rule, oxlint

<!-- @rule-summary -->

A `Set` keeps one copy of each value, so `new Set(['a', 'b', 'a'])` silently drops the second `'a'`. A repeated entry in the literal is almost always a typo for a value that is now missing. The rule reports each entry equal to an earlier one, using the same SameValueZero equality the `Set` uses, or the same reference such as `foo.bar` twice.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| **Severity** | Medium                                                                                                                                     |
| **Auto-Fix** | No                                                                                                                                         |
| **Category** | Reliability                                                                                                                                |
| **Same as**  | [`unicorn/no-duplicate-set-values`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-duplicate-set-values.md) |

## Examples

### ❌ Incorrect

```js
const roles = new Set(['admin', 'editor', 'admin']);
const codes = new Set([0, -0]);
const keys = new Set([config.a, config['a']]);
```

### ✅ Correct

```js
const roles = new Set(['admin', 'editor', 'viewer']);
const objects = new Set([{}, {}]);
const ids = new Set([nextId(), nextId()]);
```

## What is not reported

- Object, array and regex literals, calls and `Symbol()`: each creates a new value.
- Spread elements; the other entries are still compared.
- `new Set` called through `globalThis.Set`, a local `Set` binding, or without `new`.

## Options

This rule has no options.

## Known False Negatives

- Values built from strings (`'a' + 'b'` against `'ab'`) are not folded.

## When Not To Use It

Turn it off if `unicorn/no-duplicate-set-values` already runs on the same files.
