---
title: no-invalid-response-options
description: Disallow `Response` statuses and bodies that throw
tags: ['reliability', 'platform-apis']
category: quality
autofix: false
---

> **Keywords:** no-invalid-response-options, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

Disallow `Response` statuses and bodies that throw.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                            |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Medium                                                                                                                                             |
| **Auto-Fix** | No                                                                                                                                                 |
| **Category** | Reliability                                                                                                                                        |
| **Same as**  | [`unicorn/no-invalid-response-options`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-invalid-response-options.md) |

## Examples

### ❌ Incorrect

```js
new Response('done', { status: 204 });
Response.redirect(url, 200);
```

### ✅ Correct

```js
new Response(null, { status: 204 });
Response.redirect(url, 303);
```

## What is not reported

- A status or options object the source does not prove.

## Options

This rule has no options.

## Known False Negatives

- A body or status held in a `let`, a parameter or a second `const` hop.

## When Not To Use It

Turn it off if `unicorn/no-invalid-response-options` already runs on the same files.
