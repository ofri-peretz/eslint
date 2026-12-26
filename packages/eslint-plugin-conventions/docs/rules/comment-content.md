---
title: comment-content
description: 'Comments spell technical names the way their owners do.'
tags: ['conventions']
category: quality
autofix: false
---

> **Keywords:** comment-content, ESLint rule, oxlint

<!-- @rule-summary -->

Comments spell technical names the way their owners do.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-conventions`](https://www.npmjs.com/package/eslint-plugin-conventions).

## Quick Summary

| Aspect       | Details                   |
| ------------ | ------------------------- |
| **Severity** | Low                       |
| **Auto-Fix** | None                      |
| **Category** | Conventions               |
| **Same as**  | `unicorn/comment-content` |

## Examples

### ❌ Incorrect

```ts
// Sends the json to the api
```

### ✅ Correct

```ts
// Sends the JSON to the API
```

## Options

`terms` (object) maps a lower-case word to its spelling. `extendDefaults` (boolean, default `true`) keeps the built-in names: API, CSS, HTML, HTTP, JSON, URL, JavaScript, TypeScript, GitHub and GraphQL.

## Known False Negatives

- Words in code spans, quotes, links, paths, calls and commented-out code are skipped.

## When Not To Use It

Turn it off if your comments are not prose your team reviews.
