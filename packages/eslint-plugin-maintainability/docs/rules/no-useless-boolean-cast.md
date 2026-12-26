---
title: no-useless-boolean-cast
description: Disallow !! and Boolean() on the value a builtin array predicate callback returns.
tags: ['maintainability', 'redundancy']
category: quality
autofix: false
---

> **Keywords:** no-useless-boolean-cast, Boolean, double negation, filter, some, every, ESLint rule, oxlint

<!-- @rule-summary -->

`items.filter(item => !!item.ok)` coerces a value that `filter` coerces anyway. The rule reports `!!x` and the global `Boolean(x)` when they are the whole value returned from the callback of `every`, `filter`, `find`, `findIndex`, `findLast`, `findLastIndex` or `some` on a provably builtin array.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                                                               |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                                                   |
| **Auto-Fix** | None (removing the cast can change the type TypeScript infers)                                                                                        |
| **Category** | Maintainability                                                                                                                                       |
| **Same as**  | [`unicorn/no-useless-boolean-cast`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-boolean-cast.md) (narrower) |

## Examples

### ❌ Incorrect

```js
const users = getUsers();
users.filter((user) => !!user.active);
users.some((user) => Boolean(user.role));
users.find(function (user) {
  return !!user.id;
});
```

### ✅ Correct

```js
const users = getUsers();
users.filter((user) => user.active);
users.some((user) => user.role);
```

## Options

This rule has no options.

## What is not reported

- A receiver that is not proven to be a builtin array (a parameter without an annotation, `this.items`, a class with its own `filter`).
- A cast that is only part of the result (`!!a && b`), is in a branch (`c ? !!a : b`), or is wrapped in `as`, `!` or `satisfies`.
- A callback that is `async` or a generator, or that is not the first argument of the call.
- `x => !!x` and `x => Boolean(x)`: a bare wrapper of the parameter is for `prefer-native-coercion-functions`, which wants `filter(Boolean)`.
- Shadowed `Boolean`, `a?.filter(...)`, `a.filter?.(...)`, `a[method](...)`.

## Known False Negatives

- A cast in a branch or inside `&&`, `||` or `??` is not reported, even though it is just as redundant.
- Callbacks passed through a variable (`const pick = x => !!x.ok; items.filter(pick)`) are not followed.
- `Array#filter` with a type-guard callback: the cast may be there on purpose so TypeScript infers `boolean`; removing it can change inference, so check the types after fixing.

## When Not To Use It

A callback that declares its return type (`: boolean`, or a `x is T` predicate) is
not reported: the cast is what makes it type-check.

Turn it off if the code base casts explicitly in predicates for readability, or relies on inferred `boolean` return types.
