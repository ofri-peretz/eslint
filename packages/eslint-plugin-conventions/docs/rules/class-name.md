---
title: class-name
description: 'Enforce a naming format on classes and interfaces (PascalCase by default).'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** class-name, ESLint rule, oxlint

<!-- @rule-summary -->

Enforce a naming format on classes and interfaces (PascalCase by default).
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                                                                             |
| ------------ | ----------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                 |
| **Auto-Fix** | None                                                                                |
| **Category** | Conventions                                                                         |
| **Same as**  | [`sonarjs/class-name`](https://sonarsource.github.io/rspec/#/rspec/S101/javascript) |

## Examples

### ❌ Incorrect

```js
class my_class {}
```

### ✅ Correct

```js
class MyClass {}
```

## Options

`format` (string, default `^[A-Z][a-zA-Z0-9]*$`) is the regular expression a class or interface name must match.

## Known False Negatives

- Anonymous classes.
- Names set through a computed assignment.

## When Not To Use It

Turn it off if [`sonarjs/class-name`](https://sonarsource.github.io/rspec/#/rspec/S101/javascript) already runs on the same files.
