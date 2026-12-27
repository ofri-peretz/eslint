---
title: no-useless-coercion
description: Disallow String(), Number(), Boolean(), template and !! coercions of a value that already has that type.
tags: ['maintainability', 'unnecessary-code']
category: quality
autofix: false
---

> **Keywords:** no-useless-coercion, ESLint rule, oxlint

<!-- @rule-summary -->

`String('a')`, `Number(+x)`, `Boolean(a === b)`, a template with one string and `!!x` in a test coerce a value that already has the target type, or into a context that coerces anyway. Only operands whose type is syntactic are reported.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-maintainability`](https://www.npmjs.com/package/eslint-plugin-maintainability).

## Quick Summary

| Aspect       | Details                                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | Low                                                                                                                                |
| **Auto-Fix** | None                                                                                                                               |
| **Category** | Maintainability                                                                                                                    |
| **Same as**  | [`unicorn/no-useless-coercion`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-useless-coercion.md) |

## Examples

### ❌ Incorrect

```js
String('a');
Number(+x);
Boolean(a === b);
const s = `${'a'}`;
if (!!x) {
}
```

### ✅ Correct

```js
'a';
+x;
a === b;
const s = 'a';
if (x) {
}
```

## Options

This rule has no options.

## What is not reported

- `String(x)`, `Number(x)` and `Boolean(x)` of a variable, call or member: the type is unknown.
- `Number(a - b)` and `Number(-x)`: the operand can be a bigint, so it is not proven a number.
- A shadowed `String`, `Number` or `Boolean`, calls with zero, two or spread arguments, `new String(x)` and optional calls.
- Templates with text, with more than one expression, or tagged templates.
- `Boolean(x)` and `!!x` outside an `if`/`while`/`do`/`for`/conditional test or a `!` operand.

## Known False Negatives

- `const s = 'a'; String(s)` is not reported: variables are never proven.
- `if (Boolean(x) as boolean)` and `if (!!x as boolean)` are not reported: a TypeScript wrapper around the coercion hides the test context.
- `a && Boolean(b)` and `Boolean(x) || y` are not reported (truthiness context through logical operators is not followed).

## When Not To Use It

Turn it off if you coerce on purpose to document the expected type of a value, or to narrow an `unknown`.
