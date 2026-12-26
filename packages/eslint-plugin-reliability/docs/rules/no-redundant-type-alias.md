---
title: no-redundant-type-alias
description: Disallow type aliases that only rename a primitive type or another alias.
tags: ['reliability', 'typescript']
category: quality
autofix: false
---

> **Keywords:** no-redundant-type-alias, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

A type alias whose whole body is a keyword type (`type Id = string`) or a bare reference to another `type` alias declared in the file (`type B = A`) adds a second name for something that already has one. The rule decides by structure only: the alias body is a primitive keyword (`string`, `number`, `boolean`, `bigint`, `symbol`, `any`, `unknown`, `never`, `void`, `null`, `undefined`), or an identifier that resolves to a `type` alias declaration, with no type arguments. Interfaces, classes, enums and imports are never treated as aliases.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect          | Details                                                                                          |
| --------------- | ------------------------------------------------------------------------------------------------ |
| **Severity**    | Low                                                                                              |
| **Auto-Fix**    | No                                                                                               |
| **Category**    | Reliability                                                                                      |
| **Recommended** | No: whether a second name earns its place is a matter of taste                                   |
| **Same as**     | [`sonarjs/redundant-type-aliases`](https://sonarsource.github.io/rspec/#/rspec/S6564/javascript) |

## Examples

### ❌ Incorrect

```ts
type Name = string;
type Shape = { a: string };
type Same = Shape;
```

### ✅ Correct

```ts
type Shape = { a: string };
type Maybe = Shape | null;
type Box<T> = { value: T };
type StringBox = Box<string>;
interface Base {}
type Alias = Base; // an interface, not an alias
```

## What is not reported

- An alias of an object, union, tuple, function, mapped or generic type, or of a type with type arguments.
- An alias of an interface, class, enum, imported type or undeclared name.
- A qualified name (`ns.Type`).

## Options

This rule has no options.

## When Not To Use It

Do not enable it where aliases such as `type UserId = string` or `type Milliseconds = number` are a deliberate way to document what a primitive means: the rule cannot tell intent from noise, which is why it is not in the recommended preset. Enable it for codebases that prefer the primitive written out.

## Known False Negatives

- Aliases of other shapes that add nothing (`type A = string | string`, `type A = (string)`) are not reported.
- An alias of a type imported from another file is not followed.
