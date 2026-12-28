---
title: no-error-property-assignment
description: 'Disallow assigning name, stack or cause on a built-in error'
tags: ['reliability', 'errors']
category: quality
autofix: false
---

> **Keywords:** no-error-property-assignment, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

Patching a built-in error after it is built loses information. `cause` belongs in the constructor and a `name` belongs on a subclass.

<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | MEDIUM                                                                                                                                               |
| **Auto-Fix** | No                                                                                                                                                   |
| **Category** | Quality                                                                                                                                              |
| **Same as**  | [`unicorn/no-error-property-assignment`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-error-property-assignment.md) |

## Examples

### ❌ Incorrect

```ts
const error = new Error('failed');
error.name = 'ConfigError';
error.cause = original;
```

### ✅ Correct

```ts
class ConfigError extends Error {
  name = 'ConfigError';
}
throw new ConfigError('failed', { cause: original });
```

## What is not reported

- `message`, `code` and other properties; `errors` except on an `AggregateError`.
- Errors that arrive as parameters, imports or catch bindings.
- A variable whose value the file does not fix at that point.

## Options

This rule has no options.

## Known False Negatives

Errors built by a factory or a subclass.

## When Not To Use It

Turn it off if you rewrite stacks, as some RPC layers do.
