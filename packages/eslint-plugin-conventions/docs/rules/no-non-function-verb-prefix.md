---
title: no-non-function-verb-prefix
description: 'A name that starts with a verb must hold a function.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** no-non-function-verb-prefix, ESLint rule, oxlint

<!-- @rule-summary -->

A name that starts with a verb must hold a function.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                                                                                                                                |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                                    |
| **Auto-Fix** | None                                                                                                                                   |
| **Category** | Conventions                                                                                                                            |
| **Same as**  | [`sonarjs/no-non-function-verb-prefix`](https://github.com/SonarSource/SonarJS/blob/master/packages/analysis/src/jsts/rules/README.md) |

## Examples

### ❌ Incorrect

```js
const getUser = 'ada';
const createId = [1, 2];
```

### ✅ Correct

```js
const getUser = () => 'ada';
const user = 'ada';
```

## Options

`verbs` (string array) replaces the default verbs: get, set, fetch, create, build, handle, compute, calculate, parse, validate, render, remove, delete. A name matches when the verb is followed by an upper-case letter, a digit, `_` or `$` (so `getter` and `get` pass). With type information the value is judged by its type; without it only literal, template, array and object initializers are reported.

## Known False Negatives

- Without type information, a value computed by a call or identifier is never reported.

## When Not To Use It

Turn it off if your naming convention allows verb-prefixed nouns (`setUp` as a noun).
