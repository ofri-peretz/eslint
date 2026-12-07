---
title: no-blanket-eslint-disable
description: Disallow eslint-disable comments that name no rule.
tags: ['conventions', 'ai-generated-code', 'lint-hygiene']
category: quality
autofix: false
---

> **Keywords:** no-blanket-eslint-disable, abusive eslint-disable, blanket disable, eslint-disable without rule, ESLint rule, oxlint

<!-- @rule-summary -->

`/* eslint-disable */` or `// eslint-disable-next-line` with no rule list turns off every rule, including the ones nobody meant to silence. It is the usual shortcut an agent takes to make a lint run pass.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                                                                                                                                        |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Medium (every rule silenced, including security rules)                                                                                         |
| **Auto-Fix** | None                                                                                                                                           |
| **Category** | Conventions                                                                                                                                    |
| **Same as**  | [`unicorn/no-abusive-eslint-disable`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-abusive-eslint-disable.md) |

## Examples

### ❌ Incorrect

```js
/* eslint-disable */
// eslint-disable-next-line -- flaky
console.log(data);
```

### ✅ Correct

```js
// eslint-disable-next-line no-console -- CLI output
console.log(data);
```

## What is not reported

- A directive that names one or more rules, with or without a `--` reason.
- `eslint-enable`, and prose that mentions the directive anywhere but at the start of a comment.

## When Not To Use It

Turn it off if `unicorn/no-abusive-eslint-disable` already runs on the same files.
