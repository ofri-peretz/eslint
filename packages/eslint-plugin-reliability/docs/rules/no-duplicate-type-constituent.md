---
title: no-duplicate-type-constituent
description: Disallow listing the same type twice in a union or intersection.
tags: ['reliability', 'typescript']
category: quality
autofix: false
---

> **Keywords:** no-duplicate-type-constituent, ESLint rule, oxlint, reliability

<!-- @rule-summary -->

A union or intersection that lists the same member twice (`A | B | A`, `string & string`) says nothing the first occurrence did not: the repeat is a copy-paste leftover, or it was meant to be a different type. Members are compared by their tokens, so spacing and comments do not hide a duplicate. Every repeat after the first is reported. TypeScript only.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                             |
| ------------ | --------------------------------------------------------------------------------------------------- |
| **Severity** | Medium                                                                                              |
| **Auto-Fix** | No                                                                                                  |
| **Category** | Reliability                                                                                         |
| **Same as**  | [`sonarjs/no-duplicate-in-composite`](https://sonarsource.github.io/rspec/#/rspec/S4621/javascript) |

## Examples

### ❌ Incorrect

```ts
type Id = string | number | string;
type Both = Readable & Writable & Readable;
function f(x: Array<string> | Array<string>) {}
```

### ✅ Correct

```ts
type Id = string | number;
type Both = Readable & Writable;
function f(x: Array<string> | Array<number>) {}
```

## What is not reported

- The same type in two different unions or intersections.
- A member that is shared with a union or intersection nested inside it: `A & (A | B)`.
- The same generic with different type arguments: `Array<string> | Array<number>`.

## Options

This rule has no options.

## When Not To Use It

Turn it off in generated type declarations, where a union is built by a tool that does not de-duplicate. The rule is on in the recommended preset.

## Known False Negatives

- Members that mean the same but are spelled differently are not compared: `'a' | "a"`, `{ a: 1; b: 2 } | { b: 2; a: 1 }`, an alias and the type it names (`type X = string; X | string`).
- A duplicate hidden behind a nested union (`A | (A | B)`) is not reported.
