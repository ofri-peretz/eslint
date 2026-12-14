---
title: no-impossible-char-comparison
description: Disallow comparing one character of a string with a longer string.
tags: ['reliability', 'strings', 'logic']
category: quality
autofix: false
---

> **Keywords:** no-impossible-char-comparison, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

`s[0]`, `s.at(0)` and `s.charAt(0)` each give a single character, so `s[0] === 'ab'` is always false and `s[0] !== 'ab'` always true. It is usually a `startsWith` written the long way. The rule reports an equality test between a one-character read of a known string and a static string of two or more characters.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                            |
| ------------ | -------------------------------------------------------------------------------------------------- |
| **Severity** | Medium                                                                                             |
| **Auto-Fix** | No                                                                                                 |
| **Category** | Reliability                                                                                        |
| **Same as**  | [`unicorn/no-invalid-character-comparison`](https://github.com/sindresorhus/eslint-plugin-unicorn) |

## Examples

### ❌ Incorrect

```js
const name = 'admin';
if (name[0] === 'ad') grant();
if (name.charAt(0) == 'ad') grant();
```

### ✅ Correct

```js
const name = 'admin';
if (name.startsWith('ad')) grant();
if (name[0] === 'a') grant();
```

## What is not reported

- A variable index (`s[i]`), and ordering operators.
- One-character, empty and non-string comparands.
- A subject that is not provably a string (an unknown value or one only typed as `string`).

## Options

This rule has no options.

## Known False Negatives

- The subject must be a string or template literal, a `const` bound to one, or `String(x)`. A value only annotated as `string` is not read.

## When Not To Use It

Turn it off if `unicorn/no-invalid-character-comparison` already runs on the same files.
