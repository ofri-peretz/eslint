---
title: no-incorrect-template-string-interpolation
description: 'Disallow a template placeholder that is missing its $ or {'
tags: ['reliability', 'strings']
category: quality
autofix: false
---

> **Keywords:** no-incorrect-template-string-interpolation, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

`{name}` or `$name}` inside a template literal prints the braces instead of the value of `name`.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                                                          |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | MEDIUM                                                                                                                                                                           |
| **Auto-Fix** | No                                                                                                                                                                               |
| **Category** | Quality                                                                                                                                                                          |
| **Same as**  | [`unicorn/no-incorrect-template-string-interpolation`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-incorrect-template-string-interpolation.md) |

## Examples

### ❌ Incorrect

```ts
const name = user.name;
log(`Hello {name}`);
log(`Hello $name}`);
```

### ✅ Correct

```ts
log(`Hello ${name}`);
```

## What is not reported

- A `{name}` placeholder whose first name is not in scope: `/users/{id}`, ICU and URI templates. `$name}` is reported either way.
- A call that also passes the name in an object: ``format(`Hi {name}`, { name })``.
- Tagged templates, plain strings, escaped `\\{name}`, block comments, `import {a}` / `const {a}` lines in generated code.

## Options

This rule has no options.

## Known False Negatives

A `{name}` placeholder for a misspelled or missing variable, or a placeholder with a call, index or operator inside.

## When Not To Use It

Turn it off where template literals carry placeholders that are filled later and reuse in-scope names.
