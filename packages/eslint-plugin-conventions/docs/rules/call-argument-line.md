---
title: call-argument-line
description: 'A call's opening parenthesis belongs on the line where the callee ends.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** call-argument-line, ESLint rule, oxlint

<!-- @rule-summary -->

A call's opening parenthesis belongs on the line where the callee ends.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                          |
| **Auto-Fix** | None                                                                                         |
| **Category** | Conventions                                                                                  |
| **Same as**  | [`sonarjs/call-argument-line`](https://sonarsource.github.io/rspec/#/rspec/S1472/javascript) |

## Examples

### ❌ Incorrect

```js
foo(1, 2);
new Foo(1);
```

### ✅ Correct

```js
foo(1, 2);
new Foo(1);
```

## Options

This rule has no options. Arguments may still start on a later line (`foo(\n  a,\n)`); only the `(` is checked.

## Known False Negatives

- A call whose callee ends in a template literal or comment spanning lines.

## When Not To Use It

Turn it off if Prettier already reformats every call.
