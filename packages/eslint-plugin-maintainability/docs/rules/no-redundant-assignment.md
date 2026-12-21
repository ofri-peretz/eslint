---
title: no-redundant-assignment
description: Disallow assigning a variable the value it already holds in straight-line code.
tags: ['maintainability', 'readability']
category: quality
autofix: false
---

> **Keywords:** no-redundant-assignment, redundant assignment, same value, dead store, ESLint rule, oxlint

<!-- @rule-summary -->

Assigning a variable the same literal or identifier it already holds, with only simple assignments in between, is a leftover from an edit. The rule follows one statement list (a block or the program) and forgets everything at the first statement it does not understand, such as a call, a branch or a loop.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                            |
| ------------ | -------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                |
| **Auto-Fix** | None                                                                                               |
| **Category** | Maintainability                                                                                    |
| **Same as**  | [`sonarjs/no-redundant-assignments`](https://sonarsource.github.io/rspec/#/rspec/S4165/javascript) |

## Examples

### ❌ Incorrect

```js
let status = 'idle';
status = 'idle';
```

### ✅ Correct

```js
let status = 'idle';
```

## What is not reported

- Anything after a call, branch, loop or other statement: any of them may change the variable.
- Right-hand sides other than a primitive literal or an identifier (a call, an object, a regular expression).
- A copy of a variable whose source was written in between.

## Options

This rule has no options.

## Known False Negatives

- Redundancy across branches or loops, which `sonarjs/no-redundant-assignments` finds with a data-flow analysis; this rule looks only along one statement list.
- Values computed by an expression, such as `x = 1 + 1` twice.

## When Not To Use It

Turn it off if `sonarjs/no-redundant-assignments` already runs on the same files.
