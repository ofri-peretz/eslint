---
title: no-shared-fill-reference
description: Disallow `Array#fill` with an object, array or instance, which shares one reference across every slot.
tags: ['reliability', 'arrays', 'logic']
category: quality
autofix: false
---

> **Keywords:** no-shared-fill-reference, array fill, shared reference, Array.from, ESLint rule, oxlint

<!-- @rule-summary -->

`new Array(3).fill([])` does not make three arrays. It puts the same array in every slot, so pushing into `grid[0]` also changes `grid[1]` and `grid[2]`. The rule reports `.fill(x)` when `x` is an object, array or class literal, a `new` expression, or a `const` holding one of those.
<!-- @/rule-summary -->

This rule is part of [`eslint-plugin-reliability`](https://www.npmjs.com/package/eslint-plugin-reliability).

## Quick Summary

| Aspect       | Details                                                                                                                                                        |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Severity** | High                                                                                                                                                           |
| **Auto-Fix** | No                                                                                                                                                             |
| **Category** | Reliability                                                                                                                                                    |
| **Same as**  | [`unicorn/no-array-fill-with-reference-type`](https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/no-array-fill-with-reference-type.md) |

## Examples

### ❌ Incorrect

```js
const grid = new Array(3).fill([]);
const rows = Array(n).fill({ count: 0 });
const seen = new Array(4).fill(new Map());
```

### ✅ Correct

```js
const grid = Array.from({ length: 3 }, () => []);
const zeros = new Array(3).fill(0);
const buffer = new Uint8Array(8).fill(255);
```

## What is not reported

- Primitives, functions, regex literals and `new RegExp(…)`.
- Values whose origin is unknown: `obj.value`, `this.value`, a parameter, a `var`, a reassigned `let`.
- Optional calls (`arr?.fill({})`, `arr.fill?.({})`) and computed method names held in a variable.
- Receivers typed or built as something other than an array: `Uint8Array`, `Set`, a canvas context, an object literal, `new X()` held in a `const`, a typed array built in place, `Buffer.alloc()`/`allocUnsafe()`/`from()`, `Uint8Array.from()`/`of()`, or a call to a local function whose return type is not an array.
- A class declared in the file (`Arrays.fill(arr, 0)` on your own static method) and a `getContext('2d')` result.
- A `new Path2D()` passed to a receiver that is not built as an array (`ctx.fill(path)`).
- An array passed to the `fill` of an imported or required value, which is that module's own method: prettier's `builders.fill(parts)`.
- An object passed to a value built from an `@svgdotjs/svg.js` (or `svg.js`) import, which sets the element's paint: `SVG().rect(10, 10).fill({ color })`, also through `const`s.

## Options

This rule has no options.

## Known False Negatives

- A shared value reached through a function call (`fill(makeShared())`) is not followed.
- An array filled with a shared array, when it is imported: `import { rows } from './state'; rows.fill([])`. Objects and instances are still reported there.
- A `Buffer` or typed array received as an untyped parameter cannot be told from an array, so it is still reported. So is svg.js `fill({ … })` on a parameter or a class field, whose origin is unknown.
- A real array reached through an svg.js value is not reported when filled with an object: `draw.children().fill({})`.

## When Not To Use It

Turn it off if `unicorn/no-array-fill-with-reference-type` already runs on the same files.
