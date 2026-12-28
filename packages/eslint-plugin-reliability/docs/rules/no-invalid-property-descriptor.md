---
title: no-invalid-property-descriptor
description: Disallow property descriptors that throw or are silently ignored
tags: ['reliability', 'platform-apis']
category: quality
autofix: false
---

> **Keywords:** no-invalid-property-descriptor, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

Disallow property descriptors that throw or are silently ignored.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                                  |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Medium                                                                                                                                                   |
| **Auto-Fix** | No                                                                                                                                                       |
| **Category** | Reliability                                                                                                                                              |
| **Same as**  | [`unicorn/no-invalid-property-descriptor`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-invalid-property-descriptor.md) |

## Examples

### ❌ Incorrect

```js
Object.defineProperty(object, 'id', { writeable: true });
Object.defineProperty(object, 'id', { get: getId, value: 1 });
```

### ✅ Correct

```js
Object.defineProperty(object, 'id', { writable: true });
```

## What is not reported

- Descriptors that are exported, aliased, mutated or not held in a `const`.

## Options

This rule has no options.

## Known False Negatives

- A descriptor behind `as const satisfies` used through a non-null assertion.

## When Not To Use It

Turn it off if `unicorn/no-invalid-property-descriptor` already runs on the same files.
